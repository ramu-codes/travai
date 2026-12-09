/**
 * File: utils/userResponse.js
 * Purpose: Builds the only public representation of a User document.
 * Used by: Authentication and profile controllers.
 * Security: Password hashes and internal fields are never returned.
 */
function userResponse(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    mobile: user.mobile || '',
    avatarUrl: user.avatarUrl || '',
    bio: user.bio || '',
    role: user.role === 'admin' ? 'admin' : 'user',
    accountStatus: user.accountStatus || 'active',
    preferences: user.preferences || {},
    settings: user.settings || {},
  };
}

module.exports = userResponse;
