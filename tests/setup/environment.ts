/**
 * The OPL host that launches this suite may export profile-selection variables
 * for the profile it runs in (`OPL_PROFILE_NAME`, `DSH_PROFILE`,
 * `DSH_PROFILE_DIR`). Tests that create temporary homes rely on the desktop
 * default, as they do in CI. Clear the inherited selection before each test
 * file loads; tests that exercise profile precedence pass their own `env`
 * object or stub these variables themselves.
 */
for (const name of ['OPL_PROFILE_NAME', 'DSH_PROFILE', 'DSH_PROFILE_DIR']) {
  delete process.env[name]
}
