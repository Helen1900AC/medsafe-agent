// src/config.ts

// 开发环境：通过 SSH 隧道访问 AutoDL 云端后端
export const API_BASE_URL = 'http://localhost:6006';

export const API_ENDPOINTS = {
  chat: `${API_BASE_URL}/api/chat`,
  riskCheck: `${API_BASE_URL}/api/risk/check`,
  instructionUpload: `${API_BASE_URL}/api/instruction/upload`,
  instructionSections: `${API_BASE_URL}/api/instruction/sections`,
  health: `${API_BASE_URL}/api/health`,
};