<?php
/**
 * Plugin Name: Try WordPress (development)
 * Description: Loads the Try WordPress block from this repository, to test it inside WordPress. On wordpress.org the block is part of the theme instead.
 * License: GPL-2.0-or-later
 *
 * @package wporg
 */

// Build the block first: npm run build:block.
require __DIR__ . '/src/block/index.php';

// The demo's files are in public/.
add_filter(
	'wporg_try_wordpress_assets_url',
	function () {
		return plugins_url( 'public', __FILE__ );
	}
);
