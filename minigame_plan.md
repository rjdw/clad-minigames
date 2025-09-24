Great idea! A mini-game during AI completions would be a fun and unique feature. Let me analyze the codebase and create a comprehensive plan.

[2 tools called]

Perfect! Now I have a comprehensive understanding of the codebase. Here's my detailed plan for implementing a mini-game during non-streaming completions:

# **Plan: Mini-Game During AI Completions**

## **Phase 1: Disable Streaming & Implement Full Completions**

### **1.1 Modify LLM Message Service**
**File:** `src/vs/workbench/contrib/void/electron-main/llmMessage/sendLLMMessage.impl.ts`

- **Current:** Streams responses via `onText` callbacks
- **Change:** Add a `disableStreaming` option that:
  - Collects all chunks internally
  - Only calls `onFinalMessage` when complete
  - Shows loading state during the entire request

```typescript
// Add to SendLLMMessageParams
export type SendLLMMessageParams = {
  // ... existing params
  disableStreaming?: boolean; // NEW
}

// Modify _sendOpenAICompatibleChat
const _sendOpenAICompatibleChat = async (params) => {
  if (params.disableStreaming) {
    // Collect all chunks, only call onFinalMessage at end
    let fullContent = '';
    for await (const chunk of response) {
      fullContent += chunk.choices[0]?.delta?.content ?? '';
    }
    onFinalMessage({ fullText: fullContent, ... });
  } else {
    // Current streaming behavior
  }
}
```

### **1.2 Add Global Setting**
**File:** `src/vs/workbench/contrib/void/common/voidSettingsTypes.ts`

```typescript
export type GlobalSettings = {
  // ... existing settings
  enableMiniGameMode: boolean; // NEW
  miniGameType: 'snake' | 'tetris' | 'pong'; // NEW
}

export const defaultGlobalSettings: GlobalSettings = {
  // ... existing defaults
  enableMiniGameMode: false,
  miniGameType: 'snake',
}
```

## **Phase 2: Create Mini-Game Components**

### **2.1 Game Components Structure**
**New Directory:** `src/vs/workbench/contrib/void/browser/react/src/mini-games/`

```
mini-games/
├── index.tsx              // Main game launcher
├── GameModal.tsx          // Modal wrapper
├── games/
│   ├── Snake.tsx          // Snake game
│   ├── Tetris.tsx         // Tetris game
│   └── Pong.tsx           // Pong game
└── hooks/
    └── useGameState.tsx   // Game state management
```

### **2.2 Game Modal Component**
**File:** `src/vs/workbench/contrib/void/browser/react/src/mini-games/GameModal.tsx`

```typescript
export const GameModal = ({
  isVisible,
  gameType,
  onGameEnd,
  completionProgress
}: {
  isVisible: boolean;
  gameType: 'snake' | 'tetris' | 'pong';
  onGameEnd: () => void;
  completionProgress?: number; // 0-100
}) => {
  // Full-screen modal with game
  // Progress bar showing AI completion status
  // Auto-closes when completion finishes
}
```

## **Phase 3: Integrate with Completion States**

### **3.1 Modify Chat Thread Service**
**File:** `src/vs/workbench/contrib/void/browser/chatThreadService.ts`

Add game state to the stream state:

```typescript
export type ThreadStreamState = {
  [threadId: string]: {
    // ... existing fields
    gameState?: {
      isGameActive: boolean;
      gameType: 'snake' | 'tetris' | 'pong';
      startTime: number;
    };
  };
}
```

### **3.2 Modify Chat UI Component**
**File:** `src/vs/workbench/contrib/void/browser/react/src/sidebar-tsx/SidebarChat.tsx`

Replace the loading indicator with game launcher:

```typescript
// Around line 3034-3036, replace:
{isRunning === 'LLM' || isRunning === 'idle' && !toolIsGenerating ?
  <ProseWrapper>
    {<IconLoading className='opacity-50 text-sm' />}
  </ProseWrapper> : null}

// With:
{isRunning === 'LLM' || isRunning === 'idle' && !toolIsGenerating ?
  settingsState.globalSettings.enableMiniGameMode ?
    <GameModal
      isVisible={true}
      gameType={settingsState.globalSettings.miniGameType}
      onGameEnd={() => {/* handled automatically */}}
    /> :
    <ProseWrapper>
      {<IconLoading className='opacity-50 text-sm' />}
    </ProseWrapper>
  : null}
```

### **3.3 Modify Quick Edit (Ctrl+K)**
**File:** `src/vs/workbench/contrib/void/browser/react/src/quick-edit-tsx/QuickEditChat.tsx`

Similar integration for Ctrl+K completions:

```typescript
// Around line 59-61, enhance loading icon
const loadingIcon = settingsState.globalSettings.enableMiniGameMode ?
  <GameModal
    isVisible={isStreamingRef}
    gameType={settingsState.globalSettings.miniGameType}
    onGameEnd={() => {}}
  /> :
  <div className="@@codicon @@codicon-loading @@codicon-modifier-spin" />
```

### **3.4 Modify Autocomplete Service**
**File:** `src/vs/workbench/contrib/void/browser/autocompleteService.ts`

For autocomplete completions, add game integration:

```typescript
// Around line 798-857, modify the LLM promise
newAutocompletion.llmPromise = new Promise((resolve, reject) => {

  // Show game if enabled
  if (this._settingsService.state.globalSettings.enableMiniGameMode) {
    // Trigger game modal
    this._gameService.showGame(this._settingsService.state.globalSettings.miniGameType);
  }

  const requestId = this._llmMessageService.sendLLMMessage({
    // ... existing params
    disableStreaming: this._settingsService.state.globalSettings.enableMiniGameMode, // NEW
    onFinalMessage: ({ fullText }) => {
      // Hide game
      if (this._settingsService.state.globalSettings.enableMiniGameMode) {
        this._gameService.hideGame();
      }

      // ... existing completion logic
      resolve(newAutocompletion.insertText);
    },
    // ...
  });
});
```

## **Phase 4: Game Service Architecture**

### **4.1 Create Game Service**
**File:** `src/vs/workbench/contrib/void/browser/gameService.ts`

```typescript
export interface IGameService {
  showGame(gameType: 'snake' | 'tetris' | 'pong'): void;
  hideGame(): void;
  isGameActive(): boolean;
}

export class GameService extends Disposable implements IGameService {
  private _gameModal: HTMLElement | null = null;

  showGame(gameType: 'snake' | 'tetris' | 'pong'): void {
    // Create and show full-screen game modal
    // Mount React game component
  }

  hideGame(): void {
    // Close game modal with smooth transition
    // Return focus to editor
  }
}
```

### **4.2 Register Game Service**
**File:** `src/vs/workbench/contrib/void/browser/void.contribution.ts`

```typescript
import { IGameService, GameService } from './gameService.js';

// Register the service
registerSingleton(IGameService, GameService, InstantiationType.Delayed);
```

## **Phase 5: Implementation Priority**

### **High Priority (Core Functionality):**
1. ✅ **Disable streaming option** in `sendLLMMessage.impl.ts`
2. ✅ **Global settings** for mini-game mode
3. ✅ **Simple Snake game** component
4. ✅ **Game modal integration** in chat UI
5. ✅ **Basic game service** for show/hide

### **Medium Priority (Enhanced Experience):**
1. **Progress indicator** showing completion status
2. **Multiple game options** (Tetris, Pong)
3. **Game scoring** and persistence
4. **Smooth transitions** and animations
5. **Integration with all completion types** (Chat, Ctrl+K, Autocomplete, Apply)

### **Low Priority (Polish):**
1. **Game statistics** and achievements
2. **Custom game settings** (speed, difficulty)
3. **Sound effects** and music
4. **Game selection UI** in settings
5. **Keyboard shortcuts** for game controls

## **Phase 6: Technical Considerations**

### **6.1 Performance:**
- Games run in separate React components to avoid blocking main thread
- Use `requestAnimationFrame` for smooth game loops
- Minimal impact on completion performance

### **6.2 User Experience:**
- **Instant game launch** when completion starts
- **Automatic game closure** when completion finishes
- **Seamless return** to coding workflow
- **Optional feature** - easily disabled in settings

### **6.3 Integration Points:**
- **Chat completions** → `SidebarChat.tsx`
- **Quick Edit (Ctrl+K)** → `QuickEditChat.tsx`
- **Autocomplete** → `AutocompleteService.ts`
- **Apply operations** → `EditCodeService.ts`

This plan transforms waiting time into engaging gameplay while maintaining the core AI functionality. The modular design allows for easy extension with new games and seamless integration across all completion types.
