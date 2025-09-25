/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

import { Disposable } from '../../../../base/common/lifecycle.js';
import { createDecorator } from '../../../../platform/instantiation/common/instantiation.js';
import { registerSingleton, InstantiationType } from '../../../../platform/instantiation/common/extensions.js';
import { ILogService } from '../../../../platform/log/common/log.js';

export interface IGameService {
	showGame(gameType: 'snake' | 'tetris' | 'pong' | 'youtube-shorts'): void;
	hideGame(): void;
	isGameActive(): boolean;
	updateProgress(progress: number): void;
}

export const IGameService = createDecorator<IGameService>('gameService');

export class GameService extends Disposable implements IGameService {
	private _gameContainer: HTMLElement | null = null;
	private _isGameActive: boolean = false;
	private _currentGameType: 'snake' | 'tetris' | 'pong' | 'youtube-shorts' | null = null;
	private _progressUpdateCallback: ((progress: number) => void) | null = null;

	constructor(
		@ILogService private readonly _logService: ILogService
	) {
		super();
	}

	showGame(gameType: 'snake' | 'tetris' | 'pong' | 'youtube-shorts'): void {
		if (this._isGameActive) {
			this._logService.warn('Game is already active');
			return;
		}

		this._logService.info(`Showing game: ${gameType}`);
		this._isGameActive = true;
		this._currentGameType = gameType;

		// Create game container
		this._gameContainer = document.createElement('div');
		this._gameContainer.id = 'void-game-modal';
		this._gameContainer.style.cssText = `
			position: fixed;
			top: 0;
			left: 0;
			right: 0;
			bottom: 0;
			background-color: rgba(0, 0, 0, 0.95);
			z-index: 9999;
			display: flex;
			align-items: center;
			justify-content: center;
		`;

		// Add to DOM
		document.body.appendChild(this._gameContainer);

		// Trigger React component mounting (will be done by the React side)
		const event = new CustomEvent('void-game-show', {
			detail: {
				gameType,
				container: this._gameContainer
			}
		});
		window.dispatchEvent(event);
	}

	hideGame(): void {
		if (!this._isGameActive) {
			return;
		}

		this._logService.info('Hiding game');
		this._isGameActive = false;
		this._currentGameType = null;
		this._progressUpdateCallback = null;

		// Trigger React component unmounting
		const event = new CustomEvent('void-game-hide');
		window.dispatchEvent(event);

		// Remove container after animation
		setTimeout(() => {
			if (this._gameContainer && this._gameContainer.parentNode) {
				this._gameContainer.parentNode.removeChild(this._gameContainer);
				this._gameContainer = null;
			}
		}, 300); // Match animation duration
	}

	isGameActive(): boolean {
		return this._isGameActive;
	}

	updateProgress(progress: number): void {
		if (!this._isGameActive) {
			return;
		}

		// Trigger progress update event for React component
		const event = new CustomEvent('void-game-progress', {
			detail: { progress }
		});
		window.dispatchEvent(event);
	}

	override dispose(): void {
		this.hideGame();
		super.dispose();
	}
}

// Register the service
registerSingleton(IGameService, GameService, InstantiationType.Delayed);
