// The lazy contract test only checks which modules load, and jest cannot load expo-clipboard's ESM.
module.exports = { setStringAsync: async () => true, getStringAsync: async () => "" };
