import React from 'react';
import ReactDOM from 'react-dom';
import { App } from './App';
import { FileSystemProvider } from './context/FileSystemContext';
import './userWorker';

interface ErrorBoundaryProps {
	children: React.ReactNode;
}

interface ErrorBoundaryState {
	hasError: boolean;
	error: Error | null;
	errorInfo: React.ErrorInfo | null;
}

class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
	constructor(props: ErrorBoundaryProps) {
		super(props);
		this.state = { hasError: false, error: null, errorInfo: null };
	}

	static getDerivedStateFromError(error: Error) {
		return { hasError: true, error };
	}

	componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
		console.error('CRITICAL REACT RENDER ERROR:', error, errorInfo);
		this.setState({ error, errorInfo });
	}

	render() {
		if (this.state.hasError) {
			return (
				<div
					style={{
						color: '#f87171',
						background: '#18181b',
						padding: '32px',
						fontFamily: 'Consolas, monospace',
						height: '100vh',
						boxSizing: 'border-box',
						overflow: 'auto'
					}}
				>
					<h1 style={{ color: '#ef4444', fontSize: '20px', marginBottom: '12px' }}>
						⚠️ Forge Application Error
					</h1>
					<div
						style={{
							background: '#27272a',
							padding: '16px',
							borderRadius: '6px',
							color: '#fecaca',
							marginBottom: '16px'
						}}
					>
						<b>{this.state.error?.toString()}</b>
					</div>
					<pre
						style={{
							background: '#09090b',
							padding: '16px',
							borderRadius: '6px',
							color: '#a1a1aa',
							fontSize: '12px',
							lineHeight: '1.5',
							overflowX: 'auto'
						}}
					>
						{this.state.error?.stack}
						{'\n\nComponent Stack:'}
						{this.state.errorInfo?.componentStack}
					</pre>
				</div>
			);
		}
		return this.props.children;
	}
}

ReactDOM.render(
	<React.StrictMode>
		<ErrorBoundary>
			<FileSystemProvider>
				<App />
			</FileSystemProvider>
		</ErrorBoundary>
	</React.StrictMode>,
	document.getElementById('root')
);
