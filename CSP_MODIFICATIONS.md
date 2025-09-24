# Content Security Policy (CSP) Modifications

## Overview
This document describes the Content Security Policy modifications made to the Void fork of VS Code to enable additional iframe functionality.

## Changes Made

### Modified Files
- `/src/vs/code/electron-sandbox/workbench/workbench.html`
- `/src/vs/code/electron-sandbox/workbench/workbench-dev.html`

### Specific Modifications
The `frame-src` directive has been expanded from:
```
frame-src 'self' vscode-webview:
```

To:
```
frame-src 'self' vscode-webview: data: blob: https://www.youtube.com https://www.youtube-nocookie.com
```

## Rationale

### Added Permissions
1. **`data:`** - Allows data URLs in iframes
   - Required for: Mini-game functionality during AI completions
   - Security impact: Low - data URLs are self-contained

2. **`blob:`** - Allows blob URLs in iframes
   - Required for: Dynamic content generation
   - Security impact: Low - blob URLs are created by our own code

3. **`https://www.youtube.com`** - Allows YouTube embeds
   - Required for: Future feature to show YouTube Shorts during AI processing
   - Security impact: Medium - external content, but from trusted Google domain

4. **`https://www.youtube-nocookie.com`** - Allows privacy-enhanced YouTube embeds
   - Required for: Privacy-conscious YouTube embedding
   - Security impact: Medium - same as above but with enhanced privacy

## Security Considerations

### What Remains Protected
- **Script execution** (`script-src`) - Unchanged, still restricted
- **Style injection** (`style-src`) - Unchanged, still restricted
- **Network requests** (`connect-src`) - Unchanged, still restricted
- **Worker scripts** (`worker-src`) - Unchanged, still restricted

### Risk Assessment
- **Overall Risk Level**: Low to Medium
- **Mitigation**: All iframe content is explicitly controlled by Void's code
- **User Base**: Developers who understand security implications

## Testing
After making these changes:
1. Rebuild the application with `npm run watch`
2. Reload the VS Code window (Cmd+R)
3. Verify CSP in Chrome DevTools → Security → "View page info"
4. Test iframe functionality with mini-games and YouTube embeds

## Future Considerations
If additional iframe sources are needed, they should be:
1. Added to both workbench HTML files
2. Documented in this file with rationale
3. Assessed for security impact
4. Tested thoroughly

## Rollback
To revert these changes, restore the original `frame-src` directive:
```
frame-src 'self' vscode-webview:
```

---
*Last Updated: September 23, 2025*
*Modified for: Void IDE mini-game and YouTube integration features*
