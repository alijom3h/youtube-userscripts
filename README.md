# YouTube userscripts

Tampermonkey userscripts for YouTube. To install one, open its file on GitHub, press **Raw**, and Tampermonkey shows its install page.

| Script | Version |
|---|---|
| youtube-like-ratio.user.js | 2.0.1 |
| youtube-watch-progress.user.js | 1.0 |
| youtube-search-sort.user.js | 2.4.1 |
| youtube-whole-video-strip.user.js | 3.0.1 |
| youtube-search-playlist-expand.user.js | 1.1.0 |
| youtube-lab.user.js | 0.1.1 (private test bench) |

## Whole video in one picture

Choose a frame limit, then optionally enable **Smart** for scene changes or **Unique only** to remove visually similar frames. Click the active mode again for evenly spaced frames. Analysis compares small color samples from up to 400 storyboard frames in the browser. Results are approximate. When image analysis fails, the regular strip remains available.

- **Compare** adds a video to **Research**. Select up to three videos in one tab. Search available captions to open matching timestamps. Reloading clears the selection.
- **Similar** opens a YouTube search based on the title.
- **Hide** removes a video or channel from supported lists. **Filters** also supports Shorts, watched videos with visible progress of at least 90%, watch-page recommendations, title keywords and exact channel names. Reset all restores hidden cards. Settings are saved in this browser on YouTube.
- Hover to preview, click to hold, double-click to play or use **Pin** to keep a strip visible. On search pages the toolbar joins YouTube Search Sort when available.
