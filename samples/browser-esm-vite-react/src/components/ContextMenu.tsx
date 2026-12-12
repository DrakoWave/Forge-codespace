import React, { useEffect, useRef } from 'react';
import styles from './ContextMenu.module.css';

export interface ContextMenuItem {
	label: string;
	icon?: string;
	action: () => void;
	danger?: boolean;
	separatorBefore?: boolean;
}

interface ContextMenuProps {
	x: number;
	y: number;
	items: ContextMenuItem[];
	onClose: () => void;
}

export const ContextMenu: React.FC<ContextMenuProps> = ({ x, y, items, onClose }) => {
	const menuRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const handleClickOutside = (e: MouseEvent) => {
			if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
				onClose();
			}
		};

		const handleKeyDown = (e: KeyboardEvent) => {
			if (e.key === 'Escape') onClose();
		};

		window.addEventListener('mousedown', handleClickOutside);
		window.addEventListener('keydown', handleKeyDown);
		return () => {
			window.removeEventListener('mousedown', handleClickOutside);
			window.removeEventListener('keydown', handleKeyDown);
		};
	}, [onClose]);

	// Prevent menu from clipping off-screen
	const menuWidth = 160;
	const menuHeight = items.length * 28 + 10;
	const adjustedX = Math.min(x, window.innerWidth - menuWidth - 8);
	const adjustedY = Math.min(y, window.innerHeight - menuHeight - 8);

	return (
		<div
			ref={menuRef}
			className={styles.menu}
			style={{ top: adjustedY, left: adjustedX }}
			onClick={(e) => e.stopPropagation()}
		>
			{items.map((item, idx) => (
				<React.Fragment key={idx}>
					{item.separatorBefore && <div className={styles.separator} />}
					<div
						className={`${styles.item} ${item.danger ? styles.danger : ''}`}
						onClick={() => {
							item.action();
							onClose();
						}}
					>
						{item.icon && <span>{item.icon}</span>}
						<span>{item.label}</span>
					</div>
				</React.Fragment>
			))}
		</div>
	);
};
