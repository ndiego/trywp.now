<?php
/**
 * Plugin Name: Try WordPress (development)
 * Description: Loads the Try WordPress block from this repository, to test it inside WordPress. On wordpress.org the block is part of the theme instead.
 * License: GPL-2.0-or-later
 *
 * @package wporg
 */

namespace WordPressdotorg\Try_WordPress\Development;

// Build the block first: npm run build:block.
require __DIR__ . '/src/block/index.php';

// The demo's files are in public/.
add_filter(
	'wporg_try_wordpress_assets_url',
	function () {
		return plugins_url( 'public', __FILE__ );
	}
);

/*
 * Stand in for the wordpress.org theme on the block's pages: a page that holds only the
 * block, styled by wordpress.org's stylesheets instead of the local theme's. They're the
 * copies trywp.now uses, which `npm run wp` serves at /wporg/ as they expect.
 */
add_filter(
	'template_include',
	function ( $template ) {
		return is_singular() && has_block( 'wporg/try-wordpress' ) ? __DIR__ . '/env/page-template.php' : $template;
	}
);

/**
 * The stylesheets wordpress.org's pages load, in order (see scripts/vendor-wporg.py).
 *
 * @return string[] Their URLs.
 */
function get_wporg_styles() {
	$paths = json_decode( file_get_contents( __DIR__ . '/src/wporg-styles.json' ), true );
	return array_map( 'home_url', $paths );
}
