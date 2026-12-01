<?php
/**
 * The page the development plugin gives the block: what wordpress.org's template for it
 * would be, without the local theme. See try-wordpress.php.
 *
 * @package wporg
 */

namespace WordPressdotorg\Try_WordPress\Development;

// Rendering the page's blocks is what enqueues the block's script and styles.
$content = do_blocks( get_post()->post_content );
?>
<!doctype html>
<html <?php language_attributes(); ?>>
<head>
<meta charset="<?php bloginfo( 'charset' ); ?>">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title><?php echo esc_html( wp_get_document_title() ); ?></title>
<?php foreach ( get_wporg_styles() as $href ) : ?>
<link rel="stylesheet" href="<?php echo esc_url( $href ); ?>">
<?php endforeach; ?>
<?php
wp_print_styles( 'wporg-try-wordpress-view-style' );
wp_print_scripts( 'wporg-try-wordpress-view-script' );
?>
</head>
<body class="wp-singular page-template page-template-page-download page wp-embed-responsive wp-theme-wporg-parent-2021 wp-child-theme-wporg-main-2022">
<?php echo $content; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Rendered blocks. ?>
</body>
</html>
