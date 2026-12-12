import React from 'react';

interface FileIconProps {
	name: string;
	type: 'file' | 'folder';
	isOpen?: boolean;
}

export const FileIcon: React.FC<FileIconProps> = ({ name, type, isOpen }) => {
	if (type === 'folder') {
		return <span style={{ color: '#dcb67a', marginRight: 6, fontSize: 13 }}>{isOpen ? '📂' : '📁'}</span>;
	}

	const ext = name.split('.').pop()?.toLowerCase();

	let color = '#858585';
	let label = '📄';

	switch (ext) {
		case 'ts':
		case 'tsx':
			color = '#3178c6';
			label = 'TS';
			break;
		case 'js':
		case 'jsx':
			color = '#f7df1e';
			label = 'JS';
			break;
		case 'css':
		case 'scss':
		case 'less':
			color = '#42a5f5';
			label = '#';
			break;
		case 'html':
			color = '#e44d26';
			label = '<>';
			break;
		case 'json':
			color = '#cbcb41';
			label = '{}';
			break;
		case 'md':
			color = '#519aba';
			label = 'M↓';
			break;
		case 'py':
			color = '#3572a5';
			label = 'PY';
			break;
		default:
			label = '•';
	}

	return (
		<span
			style={{
				display: 'inline-flex',
				alignItems: 'center',
				justifyContent: 'center',
				width: 18,
				height: 18,
				marginRight: 6,
				fontSize: 10,
				fontWeight: 'bold',
				color: color,
				border: `1px solid ${color}44`,
				borderRadius: 3,
				background: `${color}11`
			}}
		>
			{label}
		</span>
	);
};
