const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { sendVerificationEmail } = require('../services/emailService');

const router = express.Router();

// User.js
const userSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    isVerified: { type: Boolean, default: false },
    verificationCode: { type: String },
    verificationCodeExpires: { type: Date },
    username: { type: String, unique: true, sparse: true, trim: true },
    password: { type: String }
  },
  { timestamps: true }
);
const User = mongoose.models.User || mongoose.model('User', userSchema);

// DueDiligence.js
const dueDiligenceSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    legalCompanyName: { type: String, required: true },
    dba: { type: String },
    taxId: { type: String, required: true },
    companyAddress: { type: String, required: true },
    primaryContactRole: { type: String, required: true },
    phoneNumber: { type: String, required: true },
    percentOwnership: { type: Number, required: true, min: 0, max: 100 },
    status: {
      type: String,
      enum: ['Pending', 'Under Review', 'Approved', 'Rejected'],
      default: 'Pending'
    }
  },
  { timestamps: true }
);
const DueDiligence =
  mongoose.models.DueDiligence || mongoose.model('DueDiligence', dueDiligenceSchema);

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/;

const generateVerificationCode = () => String(Math.floor(100000 + Math.random() * 900000));

router.post('/register', async (req, res) => {
  try {
    const { firstName, lastName, email } = req.body;

    if (!firstName || !lastName || !email) {
      return res.status(400).json({ message: 'First name, last name, and email are required.' });
    }

    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: 'A valid email address is required.' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser && existingUser.isVerified) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const verificationCode = generateVerificationCode();
    const verificationCodeExpires = new Date(Date.now() + 15 * 60 * 1000);

    let user;
    if (existingUser && !existingUser.isVerified) {
      existingUser.firstName = firstName.trim();
      existingUser.lastName = lastName.trim();
      existingUser.verificationCode = verificationCode;
      existingUser.verificationCodeExpires = verificationCodeExpires;
      user = await existingUser.save();
    } else {
      user = await User.create({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: normalizedEmail,
        isVerified: false,
        verificationCode,
        verificationCodeExpires
      });
    }

    const emailResult = await sendVerificationEmail(user.email, user.firstName, verificationCode);

    return res.status(200).json({
      message: 'Verification code sent successfully.',
      emailPreviewUrl: emailResult.previewUrl,
      userId: user._id
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'Email is already in use.' });
    }
    return res.status(500).json({ message: 'Unable to complete registration.', error: error.message });
  }
});

router.post('/verify', async (req, res) => {
  try {
    const { email, code } = req.body;

    if (!email || !code) {
      return res.status(400).json({ message: 'Email and verification code are required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (!user.verificationCode || !user.verificationCodeExpires) {
      return res.status(400).json({ message: 'No active verification code found.' });
    }

    if (user.verificationCode !== String(code).trim()) {
      return res.status(400).json({ message: 'Invalid verification code.' });
    }

    if (user.verificationCodeExpires.getTime() < Date.now()) {
      return res.status(400).json({ message: 'Verification code has expired.' });
    }

    user.isVerified = true;
    user.verificationCode = null;
    user.verificationCodeExpires = null;
    await user.save();

    return res.status(200).json({ message: 'Email verified successfully.' });
  } catch (error) {
    return res.status(500).json({ message: 'Unable to verify code.', error: error.message });
  }
});

router.post('/finalize', async (req, res) => {
  try {
    const { email, username, password } = req.body;

    if (!email || !username || !password) {
      return res.status(400).json({ message: 'Email, username, and password are required.' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const normalizedUsername = username.trim();

    if (normalizedUsername.toLowerCase() === normalizedEmail) {
      return res.status(400).json({ message: 'Username cannot be the same as email.' });
    }

    if (!passwordRegex.test(password)) {
      return res.status(400).json({
        message:
          'Password must be at least 8 characters long and include uppercase, lowercase, number, and special character.'
      });
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (!user.isVerified) {
      return res.status(403).json({ message: 'Email must be verified before finalizing account.' });
    }

    const takenUsername = await User.findOne({ username: normalizedUsername });
    if (takenUsername && takenUsername._id.toString() !== user._id.toString()) {
      return res.status(409).json({ message: 'Username is already taken.' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    user.username = normalizedUsername;
    user.password = hashedPassword;
    await user.save();

    const token = jwt.sign(
      {
        sub: user._id.toString(),
        email: user.email,
        username: user.username
      },
      process.env.JWT_SECRET || 'dev_jwt_secret_change_me',
      { expiresIn: '1h' }
    );

    return res.status(200).json({
      message: 'Account finalized successfully.',
      token,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        username: user.username
      }
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'Username is already taken.' });
    }
    return res.status(500).json({ message: 'Unable to finalize account.', error: error.message });
  }
});

router.post('/duediligence', async (req, res) => {
  try {
    const payload = req.body;
    const requiredFields = [
      'userId',
      'legalCompanyName',
      'taxId',
      'companyAddress',
      'primaryContactRole',
      'phoneNumber',
      'percentOwnership'
    ];

    const missing = requiredFields.filter((field) => payload[field] === undefined || payload[field] === '');
    if (missing.length > 0) {
      return res.status(400).json({ message: `Missing required fields: ${missing.join(', ')}` });
    }

    if (Number(payload.percentOwnership) < 0 || Number(payload.percentOwnership) > 100) {
      return res.status(400).json({ message: 'percentOwnership must be between 0 and 100.' });
    }

    console.log('Due Diligence payload received:', payload);

    await DueDiligence.create({
      userId: payload.userId,
      legalCompanyName: payload.legalCompanyName,
      dba: payload.dba,
      taxId: payload.taxId,
      companyAddress: payload.companyAddress,
      primaryContactRole: payload.primaryContactRole,
      phoneNumber: payload.phoneNumber,
      percentOwnership: Number(payload.percentOwnership),
      status: payload.status || 'Pending'
    });

    return res.status(200).json({ message: 'Due diligence submitted successfully.' });
  } catch (error) {
    return res.status(500).json({ message: 'Unable to submit due diligence.', error: error.message });
  }
});

module.exports = router;
