// AutoCut AI - FFmpeg Loader
// Initial configuration

window.AutoCutFFmpegLoader = {
  loaded: false,

  async load() {
    if (!window.FFmpeg) {
      throw new Error(
        "FFmpeg WebAssembly library is missing"
      );
    }

    this.loaded = true;
    return true;
  },

  status() {
    return this.loaded
      ? "FFmpeg library detected"
      : "FFmpeg library not loaded";
  }
};
