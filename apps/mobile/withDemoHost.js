const { withMainApplication } = require('expo/config-plugins');

// [Build and setup] Set the generated Android host's developer support flag from the build type so demo
// packages can run without Metro.
module.exports = config => withMainApplication(config, mod => {
  const source = mod.modResults.contents;
  if (!source.includes('useDevSupport =')) {
    mod.modResults.contents = source.replace('context = applicationContext,', 'context = applicationContext,\n      useDevSupport = BuildConfig.DEBUG,');
  }
  return mod;
});
