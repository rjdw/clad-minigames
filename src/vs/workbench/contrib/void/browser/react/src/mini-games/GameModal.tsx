import React, { useEffect, useState, useRef } from 'react';

export interface GameModalProps {
	isVisible: boolean;
	gameType: 'snake' | 'tetris' | 'pong' | 'youtube-shorts';
	onGameEnd?: () => void;
	completionProgress?: number; // 0-100
	overlayMode?: 'fullscreen' | 'sidebar'; // New prop
}

export const GameModal: React.FC<GameModalProps> = ({
	isVisible,
	gameType,
	onGameEnd,
	completionProgress = 0,
	overlayMode = 'fullscreen'
}) => {
	const [isClosing, setIsClosing] = useState(false);
	const [iframeSrc, setIframeSrc] = useState<string>('');
	const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
	const modalRef = useRef<HTMLDivElement>(null);
	const iframeRef = useRef<HTMLIFrameElement>(null);
	const isMountedRef = useRef(false);

	// Curated list of YouTube Shorts IDs with descriptions
	const youtubeShortsVideos = [
		{ id: 'Og8kdQVBxsU', title: 'Short 1' },
		{ id: '3MbofA6X4Sc', title: 'Short 2' },
		{ id: 'XyNv1LRIoas', title: 'Short 3' },
		{ id: 'sCVgKoyDH2o', title: 'Short 4' },
		{ id: 'eKkIpY4eY6s', title: 'Short 5' },
		{ id: 'LQdto-xGUTQ', title: 'Short 6' },
		{ id: 'wunNUIyFSGY', title: 'Short 7' },
		{ id: 'MNa1cRL77po', title: 'Short 8' }
	];

	// For backward compatibility
	const youtubeShortsIds = youtubeShortsVideos.map(v => v.id);

	// Navigation functions for YouTube Shorts
	const nextVideo = () => {
		setCurrentVideoIndex((prev) => (prev + 1) % youtubeShortsIds.length);
	};

	const previousVideo = () => {
		setCurrentVideoIndex((prev) => (prev - 1 + youtubeShortsIds.length) % youtubeShortsIds.length);
	};

	// Keyboard navigation for YouTube Shorts
	useEffect(() => {
		if (gameType !== 'youtube-shorts' || !isVisible) return;

		const handleKeyPress = (e: KeyboardEvent) => {
			if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
				e.preventDefault();
				nextVideo();
			} else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
				e.preventDefault();
				previousVideo();
			}
		};

		window.addEventListener('keydown', handleKeyPress);
		return () => window.removeEventListener('keydown', handleKeyPress);
	}, [gameType, isVisible, currentVideoIndex]);

	useEffect(() => {
		if (!isVisible && !isClosing) {
			// Game should close
			setIsClosing(true);
			setTimeout(() => {
				setIsClosing(false);
				if (onGameEnd) onGameEnd();
			}, 300); // Match transition duration
		}
	}, [isVisible, isClosing, onGameEnd]);

	// Track mount state
	useEffect(() => {
		isMountedRef.current = true;
		return () => {
			isMountedRef.current = false;
		};
	}, []);

	// Initialize iframe content when visible
	useEffect(() => {
		let htmlBlobUrl: string | null = null;
		let scriptBlobUrl: string | null = null;

		if (isVisible && isMountedRef.current) {
			console.log('GameModal: Creating game content');

			// Handle YouTube Shorts differently
			if (gameType === 'youtube-shorts') {
				// For YouTube Shorts, just set the iframe src directly
				const videoId = youtubeShortsIds[currentVideoIndex];
				const youtubeUrl = `https://www.youtube.com/embed/${videoId}?autoplay=1&loop=1&playlist=${videoId}`;
				setIframeSrc(youtubeUrl);
				return;
			}

			// HTML body content for games (no scripts)
			const htmlBodyContent = `
	<div class="game-container">
		<div class="score">Score: <span id="score">0</span></div>
		<div class="game-board" id="gameBoard">
			<div class="message" id="startMessage">
				<div style="font-size: 20px; margin-bottom: 10px; color: #ffffff;">
					Press any arrow key to start
				</div>
				<div style="font-size: 14px; color: #888;">
					Use Arrow Keys or WASD
				</div>
			</div>
		</div>
		<div class="game-over" id="gameOver" style="display: none;">
			<div class="game-over-text">Game Over!</div>
			<button id="restartButton">Play Again</button>
		</div>
		<div class="instructions">Use Arrow Keys or WASD to move</div>
	</div>
	`;

			// Create blob URL for the JavaScript
			const scriptContent = `
		const GRID_SIZE = 20;
		const CELL_SIZE = 20;
		const GAME_SPEED = 200;

		let snake = [{x: 10, y: 10}];
		let food = {x: 15, y: 15};
		let direction = {x: 1, y: 0};
		let nextDirection = {x: 1, y: 0};
		let score = 0;
		let gameOver = false;
		let isStarted = false;
		let gameInterval = null;

		function drawGame() {
			const board = document.getElementById('gameBoard');
			// Clear board except for messages
			const segments = board.querySelectorAll('.snake-segment, .food');
			segments.forEach(el => el.remove());

			// Draw snake
			snake.forEach((segment, index) => {
				const div = document.createElement('div');
				div.className = 'snake-segment ' + (index === 0 ? 'snake-head' : 'snake-body');
				div.style.left = segment.x * CELL_SIZE + 'px';
				div.style.top = segment.y * CELL_SIZE + 'px';
				board.appendChild(div);
			});

			// Draw food
			const foodDiv = document.createElement('div');
			foodDiv.className = 'food';
			foodDiv.style.left = food.x * CELL_SIZE + 'px';
			foodDiv.style.top = food.y * CELL_SIZE + 'px';
			board.appendChild(foodDiv);
		}

		function generateFood() {
			do {
				food = {
					x: Math.floor(Math.random() * GRID_SIZE),
					y: Math.floor(Math.random() * GRID_SIZE)
				};
			} while (snake.some(segment => segment.x === food.x && segment.y === food.y));
		}

		function updateGame() {
			if (gameOver || !isStarted) return;

			// Apply next direction
			direction = {...nextDirection};

			// Calculate new head
			const head = {
				x: snake[0].x + direction.x,
				y: snake[0].y + direction.y
			};

			// Check wall collision
			if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
				endGame();
				return;
			}

			// Check self collision
			if (snake.some(segment => segment.x === head.x && segment.y === head.y)) {
				endGame();
				return;
			}

			// Add new head
			snake.unshift(head);

			// Check food collision
			if (head.x === food.x && head.y === food.y) {
				score += 10;
				document.getElementById('score').textContent = score;
				generateFood();
			} else {
				// Remove tail
				snake.pop();
			}

			drawGame();
		}

		function endGame() {
			gameOver = true;
			clearInterval(gameInterval);
			document.getElementById('gameOver').style.display = 'block';
		}

		function restartGame() {
			snake = [{x: 10, y: 10}];
			food = {x: 15, y: 15};
			direction = {x: 1, y: 0};
			nextDirection = {x: 1, y: 0};
			score = 0;
			gameOver = false;
			isStarted = false;
			document.getElementById('score').textContent = '0';
			document.getElementById('gameOver').style.display = 'none';
			document.getElementById('startMessage').style.display = 'block';
			drawGame();
		}

		function startGame() {
			if (isStarted) return;
			isStarted = true;
			document.getElementById('startMessage').style.display = 'none';
			gameInterval = setInterval(updateGame, GAME_SPEED);
		}

		// Keyboard controls
		document.addEventListener('keydown', (e) => {
			if (gameOver) return;

			const key = e.key.toLowerCase();

			if (!isStarted && ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(key)) {
				startGame();
			}

			// Prevent scrolling
			if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
				e.preventDefault();
			}

			// Update direction
			switch (key) {
				case 'arrowup':
				case 'w':
					if (direction.y === 0) {
						nextDirection = {x: 0, y: -1};
					}
					break;
				case 'arrowdown':
				case 's':
					if (direction.y === 0) {
						nextDirection = {x: 0, y: 1};
					}
					break;
				case 'arrowleft':
				case 'a':
					if (direction.x === 0) {
						nextDirection = {x: -1, y: 0};
					}
					break;
				case 'arrowright':
				case 'd':
					if (direction.x === 0) {
						nextDirection = {x: 1, y: 0};
					}
					break;
			}
		});

		// Wait for DOM to be ready
		if (document.readyState === 'loading') {
			document.addEventListener('DOMContentLoaded', function() {
				// Add event listener for restart button
				document.getElementById('restartButton').addEventListener('click', restartGame);
				// Initialize game
				drawGame();
			});
		} else {
			// DOM is already ready
			document.getElementById('restartButton').addEventListener('click', restartGame);
			drawGame();
		}
			`;

			const scriptBlob = new Blob([scriptContent], { type: 'application/javascript' });
			scriptBlobUrl = URL.createObjectURL(scriptBlob);
			console.log('GameModal: Created blob URL for script:', scriptBlobUrl);

			// Now create the HTML that references the script blob
			const htmlContent = `
<!DOCTYPE html>
<html>
<head>
	<style>
		* {
			margin: 0;
			padding: 0;
			box-sizing: border-box;
		}
		body {
			display: flex;
			flex-direction: column;
			align-items: center;
			justify-content: center;
			height: 100vh;
			background-color: #1e1e1e;
			color: #ffffff;
			font-family: monospace;
			overflow: hidden;
		}
		.game-container {
			display: flex;
			flex-direction: column;
			align-items: center;
			justify-content: center;
		}
		.score {
			margin-bottom: 20px;
			font-size: 24px;
			font-weight: bold;
		}
		.game-board {
			position: relative;
			width: 400px;
			height: 400px;
			border: 2px solid #4a4a4a;
			background-color: #2a2a2a;
			box-shadow: 0 0 20px rgba(0, 0, 0, 0.5);
		}
		.snake-segment {
			position: absolute;
			width: 18px;
			height: 18px;
			border: 1px solid #000;
		}
		.snake-head {
			background-color: #00ff00;
			border-radius: 4px;
		}
		.snake-body {
			background-color: #00cc00;
			border-radius: 2px;
		}
		.food {
			position: absolute;
			width: 18px;
			height: 18px;
			background-color: #ff0000;
			border: 1px solid #000;
			border-radius: 50%;
		}
		.message {
			position: absolute;
			top: 50%;
			left: 50%;
			transform: translate(-50%, -50%);
			text-align: center;
			background-color: rgba(0, 0, 0, 0.8);
			padding: 20px;
			border-radius: 8px;
		}
		.game-over {
			margin-top: 20px;
			text-align: center;
		}
		.game-over-text {
			font-size: 28px;
			color: #ff4444;
			margin-bottom: 10px;
		}
		button {
			padding: 10px 20px;
			font-size: 16px;
			background-color: #007acc;
			color: #ffffff;
			border: none;
			border-radius: 4px;
			cursor: pointer;
		}
		button:hover {
			background-color: #005a9e;
		}
		.instructions {
			margin-top: 20px;
			font-size: 14px;
			color: #888;
			text-align: center;
		}
	</style>
</head>
<body>
${htmlBodyContent}
	<script src="${scriptBlobUrl}"></script>
</body>
</html>
			`;

			// Create blob URL for the HTML
			const htmlBlob = new Blob([htmlContent], { type: 'text/html' });
			htmlBlobUrl = URL.createObjectURL(htmlBlob);
			console.log('GameModal: Created blob URL for HTML:', htmlBlobUrl);

			// Set the iframe src to the HTML blob URL
			setIframeSrc(htmlBlobUrl);

		} else if (!isVisible) {
			// Clear iframe when not visible
			setIframeSrc('');
		}

		// Cleanup function to revoke blob URLs
		return () => {
			if (htmlBlobUrl) {
				console.log('GameModal: Revoking HTML blob URL');
				URL.revokeObjectURL(htmlBlobUrl);
			}
			if (scriptBlobUrl) {
				console.log('GameModal: Revoking script blob URL');
				URL.revokeObjectURL(scriptBlobUrl);
			}
		};
	}, [isVisible, gameType, currentVideoIndex]);

	if (!isVisible && !isClosing) {
		return null;
	}

	// Different styles for fullscreen vs sidebar
	const overlayStyles = overlayMode === 'fullscreen' ? {
		position: 'fixed' as const,
		top: 0,
		left: 0,
		right: 0,
		bottom: 0,
		backgroundColor: 'rgba(0, 0, 0, 0.95)',
		display: 'flex',
		flexDirection: 'column' as const,
		alignItems: 'center',
		justifyContent: 'center',
		zIndex: 9999,
		opacity: isClosing ? 0 : 1,
		transition: 'opacity 0.3s ease-in-out',
		backdropFilter: 'blur(5px)',
		outline: 'none'
	} : {
		position: 'absolute' as const,
		top: 0,
		left: 0,
		right: 0,
		bottom: 0,
		backgroundColor: 'rgba(0, 0, 0, 0.95)',
		display: 'flex',
		flexDirection: 'column' as const,
		alignItems: 'center',
		justifyContent: 'center',
		zIndex: 10,
		opacity: isClosing ? 0 : 1,
		transition: 'opacity 0.3s ease-in-out',
		outline: 'none'
	};

	const containerStyles = overlayMode === 'fullscreen' ? {
		width: '90%',
		maxWidth: '800px',
		height: '90%',
		maxHeight: '700px',
		backgroundColor: '#1e1e1e',
		borderRadius: '8px',
		padding: '20px',
	} : {
		width: 'calc(100% - 20px)',
		margin: '10px',
		height: 'calc(100% - 20px)',
		backgroundColor: '#1e1e1e',
		borderRadius: '8px',
		padding: '15px',
	};

	return (
		<div
			ref={modalRef}
			className={`game-modal-overlay ${isClosing ? 'closing' : ''}`}
			tabIndex={-1}
			style={overlayStyles}
		>
			<div style={{
				...containerStyles,
				boxShadow: '0 0 40px rgba(0, 0, 0, 0.8)',
				display: 'flex',
				flexDirection: 'column',
				transform: isClosing ? 'scale(0.95)' : 'scale(1)',
				transition: 'transform 0.3s ease-in-out'
			}}>
				{/* Header with title and progress */}
				<div style={{
					marginBottom: '20px',
					textAlign: 'center',
					position: 'relative'
				}}>
					<h2 style={{
						color: '#ffffff',
						margin: '0 0 10px 0',
						fontSize: '28px',
						fontWeight: 'bold'
					}}>
						AI is thinking... Play while you wait!
					</h2>

					{/* Close button */}
					<button
						onClick={() => {
							if (onGameEnd) onGameEnd();
						}}
						style={{
							position: 'absolute',
							top: '-10px',
							right: '-10px',
							background: 'transparent',
							border: '1px solid #666',
							color: '#ffffff',
							fontSize: '20px',
							width: '32px',
							height: '32px',
							borderRadius: '4px',
							cursor: 'pointer',
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
							transition: 'all 0.2s'
						}}
						onMouseEnter={(e) => {
							e.currentTarget.style.backgroundColor = '#333';
							e.currentTarget.style.borderColor = '#999';
						}}
						onMouseLeave={(e) => {
							e.currentTarget.style.backgroundColor = 'transparent';
							e.currentTarget.style.borderColor = '#666';
						}}
						title="Close game (continue seeing progress)"
					>
						×
					</button>

					{/* Progress bar */}
					<div style={{
						width: '100%',
						height: '6px',
						backgroundColor: '#333',
						borderRadius: '3px',
						overflow: 'hidden',
						marginTop: '10px'
					}}>
						<div style={{
							width: `${completionProgress}%`,
							height: '100%',
							backgroundColor: '#007acc',
							transition: 'width 0.3s ease-out',
							borderRadius: '3px'
						}} />
					</div>

					{completionProgress > 0 && (
						<div style={{
							color: '#888',
							fontSize: '12px',
							marginTop: '5px'
						}}>
							{completionProgress}% complete
						</div>
					)}
				</div>

				{/* Game iframe container */}
				<div style={{
					flex: 1,
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
					minHeight: 0,
					position: 'relative'
				}}>
					{iframeSrc ? (
						<div style={{
							display: 'flex',
							flexDirection: 'column',
							alignItems: 'center',
							justifyContent: 'center',
							width: '100%',
							height: '100%',
							position: 'relative'
						}}>
							{/* YouTube Shorts navigation buttons */}
							{gameType === 'youtube-shorts' && (
								<div style={{
									display: 'flex',
									gap: overlayMode === 'sidebar' ? '10px' : '20px',
									marginBottom: overlayMode === 'sidebar' ? '5px' : '10px',
									zIndex: 10
								}}>
									<button
										onClick={previousVideo}
										style={{
											padding: overlayMode === 'sidebar' ? '4px 8px' : '8px 16px',
											backgroundColor: '#333',
											color: '#fff',
											border: 'none',
											borderRadius: '4px',
											cursor: 'pointer',
											fontSize: overlayMode === 'sidebar' ? '12px' : '14px',
											display: 'flex',
											alignItems: 'center',
											gap: '3px'
										}}
										onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#444'}
										onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#333'}
									>
										⬆️ {overlayMode === 'sidebar' ? '' : 'Previous'}
									</button>
									<span style={{
										color: '#888',
										fontSize: overlayMode === 'sidebar' ? '12px' : '14px',
										display: 'flex',
										alignItems: 'center'
									}}>
										{currentVideoIndex + 1} / {youtubeShortsIds.length}
									</span>
									<button
										onClick={nextVideo}
										style={{
											padding: overlayMode === 'sidebar' ? '4px 8px' : '8px 16px',
											backgroundColor: '#333',
											color: '#fff',
											border: 'none',
											borderRadius: '4px',
											cursor: 'pointer',
											fontSize: overlayMode === 'sidebar' ? '12px' : '14px',
											display: 'flex',
											alignItems: 'center',
											gap: '3px'
										}}
										onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#444'}
										onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#333'}
									>
										{overlayMode === 'sidebar' ? '' : 'Next'} ⬇️
									</button>
								</div>
							)}
							<iframe
							ref={iframeRef}
							src={iframeSrc}
							style={{
								width: gameType === 'youtube-shorts' && overlayMode === 'fullscreen'
									? '360px' // YouTube Shorts aspect ratio
									: '100%',
								height: gameType === 'youtube-shorts' && overlayMode === 'fullscreen'
									? '640px' // 9:16 aspect ratio for Shorts
									: '100%',
								border: 'none',
								borderRadius: '4px',
								backgroundColor: '#1e1e1e'
							}}
							title={gameType === 'youtube-shorts' ? 'YouTube Shorts' : 'Snake Game'}
							sandbox={gameType === 'youtube-shorts'
								? undefined // YouTube needs full permissions
								: "allow-scripts allow-same-origin"}
							allow={gameType === 'youtube-shorts'
								? "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
								: undefined}
							allowFullScreen={gameType === 'youtube-shorts'}
							onLoad={() => {
								console.log('GameModal: iframe loaded');
								// Focus iframe when it loads (only for games, not YouTube)
								if (gameType !== 'youtube-shorts' && iframeRef.current && iframeRef.current.contentWindow) {
									iframeRef.current.contentWindow.focus();
								}
							}}
						/>
						</div>
					) : (
						<div style={{
							width: '100%',
							height: '100%',
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
							color: '#666',
							fontSize: '16px'
						}}>
							Loading game...
						</div>
					)}
				</div>

				{/* Footer */}
				<div style={{
					marginTop: '20px',
					textAlign: 'center',
					color: '#666',
					fontSize: '12px'
				}}>
					The game will close automatically when the AI completes
				</div>
			</div>
		</div>
	);
};
