/**
 * The block in the editor: a placeholder, since the demo only runs on the page itself.
 */
import { registerBlockType } from '@wordpress/blocks';
import { useBlockProps } from '@wordpress/block-editor';
import { Placeholder } from '@wordpress/components';
import metadata from './block.json';

registerBlockType( metadata.name, {
	edit: ( { attributes } ) => (
		<div { ...useBlockProps() }>
			<Placeholder
				icon="wordpress"
				label={ metadata.title }
				instructions={
					attributes.view === 'preview'
						? 'Shows previews from a visitor’s Try WordPress site. It fills the whole page.'
						: 'Runs a live WordPress site in the visitor’s browser. It fills the whole page.'
				}
			/>
		</div>
	),
	save: () => null,
} );
