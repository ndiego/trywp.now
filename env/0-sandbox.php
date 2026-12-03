<?php
/**
 * Loads wordpress.org's shared mu-plugins in the local WordPress (`npm run wp`), as
 * its servers do: the fonts, global styles and helpers the parent theme relies on.
 *
 * @package wporg
 */

defined( 'WPINC' ) || die();

require_once WPMU_PLUGIN_DIR . '/wporg-mu-plugins/mu-plugins/loader.php';
