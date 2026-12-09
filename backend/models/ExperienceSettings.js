const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  _id: { type: String },
  welcome: { type: Boolean, default: true },
  announcement: { type: Boolean, default: true },
  tour: { type: Boolean, default: true },
  demo: { type: Boolean, default: true },
  assistant: { type: Boolean, default: true },
  message: { type: String, trim: true, maxlength: 80, default: '' },
}, { versionKey: false });

const ExperienceSettings = mongoose.model('ExperienceSettings', schema);
const fields = ['welcome', 'announcement', 'tour', 'demo', 'assistant', 'message'];
const settingsId = 'public-experience';

async function getSettings() {
  const document = await ExperienceSettings.findById(settingsId);
  const settings = document || new ExperienceSettings({ _id: settingsId });
  return Object.fromEntries(fields.map((field) => [field, settings[field]]));
}

module.exports = { ExperienceSettings, fields, settingsId, getSettings };
