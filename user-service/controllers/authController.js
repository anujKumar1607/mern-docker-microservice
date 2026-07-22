const User = require('../models/User.js');
const Session = require('../models/Session.js');
const { generateToken, generateRefreshToken } = require('../utils/jwt.js');

// Register user

// function decodeSecretMessage(htmlText) {
//     const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
//     const cellRegex = /<td[^>]*>([\s\S]*?)<\/td>/gi;
//     const tagRegex = /<[^>]+>/g;

//     const points = [];
//     let maxX = 0;
//     let maxY = 0;

//     let isHeader = true;
//     let row;

//     while ((row = rowRegex.exec(htmlText)) !== null) {
//         if (isHeader) {
//             isHeader = false;
//             continue;
//         }

//         const cells = [];
//         let cell;

//         while ((cell = cellRegex.exec(row[1])) !== null) {
//             cells.push(
//                 cell[1]
//                     .replace(tagRegex, "")
//                     .replace(/&nbsp;/g, " ")
//                     .trim()
//             );
//         }

//         if (cells.length < 3) continue;

//         const x = Number(cells[0]);
//         const ch = cells[1] || " ";
//         const y = Number(cells[2]);

//         if (Number.isNaN(x) || Number.isNaN(y)) continue;

//         points.push({ x, y, ch });

//         maxX = Math.max(maxX, x);
//         maxY = Math.max(maxY, y);
//     }

//     const grid = Array.from(
//         { length: maxY + 1 },
//         () => Array(maxX + 1).fill(" ")
//     );

//     for (const p of points) {
//         grid[p.y][p.x] = p.ch;
//     }

//     for (let y = maxY; y >= 0; y--) {
//         console.log(grid[y].join(""));
//     }
// }

// async function main() {
//     const url = "https://docs.google.com/document/d/e/2PACX-1vSvM5gDlNvt7npYHhp_XfsJvuntUhq184By5xO_pA4b_gCWeXb6dM6ZxwN8rE6S4ghUsCj2VKR21oEP/pub";

//     const response = await fetch(url);

//     if (!response.ok) {
//         throw new Error(`HTTP ${response.status}`);
//     }

//     const html = await response.text();

//     decodeSecretMessage(html);
// }

// main().catch(console.error);


const register = async (req, res) => {
  try {
    const { email, password, name, phone, role, type, restaurantId, branchId } = req.body;

    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Email already registered',
      });
    }

    // Check if phone exists
    const existingPhone = await User.findOne({ phone });
    if (existingPhone) {
      return res.status(400).json({
        success: false,
        message: 'Phone number already registered',
      });
    }

    // Create user - password will be hashed by pre-save middleware
    const user = new User({
      email,
      password,
      name,
      phone,
      role: role || 'staff',
      type: type || 'staff',
      restaurantId,
      branchId,
      status: 'active',
    });

    // Save user - this triggers the pre-save hook
    await user.save();

    // Remove password from response
    const userResponse = user.toObject();
    delete userResponse.password;

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      user: userResponse,
    });
  } catch (error) {
    // console.error('Register error:', error);

    // Handle duplicate key error
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return res.status(400).json({
        success: false,
        message: `${field} already exists`,
      });
    }

    // Handle validation errors
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map((err) => ({
        field: err.path,
        message: err.message,
      }));
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors,
      });
    }

    res.status(500).json({
      success: false,
      message: error.message || 'Internal server error',
    });
  }
};

// Login user
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User Not found',
      });
    }

    // Check password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentialssss',
      });
    }

    // Check status
    if (user.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'Account is inactive. Please contact support.',
      });
    }

    // Generate tokens
    const token = generateToken(user._id);
    const refreshToken = generateRefreshToken();

    // Save session
    const session = new Session({
      userId: user._id,
      token,
      refreshToken,
      deviceInfo: req.headers['user-agent'] || 'Unknown Device',
      ipAddress: req.ip || req.connection.remoteAddress,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });
    await session.save();

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Remove password from response
    const userResponse = user.toObject();
    delete userResponse.password;

    res.json({
      success: true,
      message: 'Login successful',
      user: userResponse,
      accessToken: token,
      refreshToken: refreshToken,
    });
  } catch (error) {
    // console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
};

// Logout user
const logout = async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];

    if (token) {
      await Session.findOneAndDelete({ token });
    }

    res.json({
      success: true,
      message: 'Logged out successfully',
    });
  } catch (error) {
    // console.error('Logout error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
};

// Get user profile
const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select('-password')
      .populate('restaurantId', 'name email')
      .populate('branchId', 'name address');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    res.json({
      success: true,
      user,
    });
  } catch (error) {
    // console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
};

// Update user profile
const updateProfile = async (req, res) => {
  try {
    const { name, phone, avatar } = req.body;

    // Check if phone is taken by another user
    if (phone) {
      const existingPhone = await User.findOne({
        phone,
        _id: { $ne: req.user._id },
      });
      if (existingPhone) {
        return res.status(400).json({
          success: false,
          message: 'Phone number already in use',
        });
      }
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { name, phone, avatar },
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user,
    });
  } catch (error) {
    // console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
};

// Change password
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    // Validate current password
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    const isPasswordValid = await user.comparePassword(currentPassword);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect',
      });
    }

    // Update password - will be hashed by pre-save middleware
    user.password = newPassword;
    await user.save();

    res.json({
      success: true,
      message: 'Password changed successfully',
    });
  } catch (error) {
    //console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
};

// Refresh token
const refreshToken = async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        message: 'Refresh token required',
      });
    }

    const session = await Session.findOne({ refreshToken });
    if (!session) {
      return res.status(401).json({
        success: false,
        message: 'Invalid refresh token',
      });
    }

    // Generate new tokens
    const newToken = generateToken(session.userId);
    const newRefreshToken = generateRefreshToken();

    // Update session
    session.token = newToken;
    session.refreshToken = newRefreshToken;
    session.expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await session.save();

    res.json({
      success: true,
      accessToken: newToken,
      refreshToken: newRefreshToken,
    });
  } catch (error) {
    // console.error('Refresh token error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
};

module.exports = {
  register,
  login,
  logout,
  getProfile,
  updateProfile,
  changePassword,
  refreshToken,
};
