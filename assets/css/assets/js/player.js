(function(){
  const video = document.getElementById('video');
  const playBtn = document.getElementById('playBtn');
  const rewindBtn = document.getElementById('rewindBtn');
  const forwardBtn = document.getElementById('forwardBtn');
  const muteBtn = document.getElementById('muteBtn');
  const fullscreenBtn = document.getElementById('fullscreenBtn');
  const progressBar = document.getElementById('progressBar');
  const playedBar = document.getElementById('playedBar');
  const bufferedBar = document.getElementById('bufferedBar');
  const timeEl = document.getElementById('time');
  const settingsBtn = document.getElementById('settingsBtn');
  const qualityMenu = document.getElementById('qualityMenu');
  const qualityOptions = Array.from(document.querySelectorAll('.quality-option'));
  const videoWrap = document.getElementById('videoWrap');

  // Helpers
  function formatTime(s){
    if (!isFinite(s)) return '0:00';
    const m = Math.floor(s/60);
    const sec = Math.floor(s%60).toString().padStart(2,'0');
    return `${m}:${sec}`;
  }

  // Play / Pause
  function updatePlayButton(){
    if (video.paused) {
      playBtn.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
      playBtn.setAttribute('title','Play');
      playBtn.setAttribute('aria-label','Play');
    } else {
      playBtn.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>';
      playBtn.setAttribute('title','Pause');
      playBtn.setAttribute('aria-label','Pause');
    }
  }

  playBtn.addEventListener('click', ()=>{
    if (video.paused) video.play(); else video.pause();
    updatePlayButton();
  });

  video.addEventListener('play', updatePlayButton);
  video.addEventListener('pause', updatePlayButton);

  // Rewind / Forward
  rewindBtn.addEventListener('click', ()=> {
    video.currentTime = Math.max(0, video.currentTime - 10);
  });
  forwardBtn.addEventListener('click', ()=> {
    video.currentTime = Math.min(video.duration || Infinity, video.currentTime + 10);
  });

  // Mute
  function updateMuteButton(){
    if (video.muted || video.volume === 0){
      muteBtn.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M16.5 12l3.5 3.5V8.5L16.5 12zM5 9v6h4l5 5V4L9 9H5z"/></svg>';
      muteBtn.setAttribute('title','Unmute');
    } else {
      muteBtn.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M5 9v6h4l5 5V4L9 9H5z"/></svg>';
      muteBtn.setAttribute('title','Mute');
    }
  }
  muteBtn.addEventListener('click', ()=>{
    video.muted = !video.muted;
    updateMuteButton();
  });
  video.addEventListener('volumechange', updateMuteButton);
  updateMuteButton();

  // Time & progress
  function refreshProgress(){
    const duration = video.duration || 0;
    const current = video.currentTime || 0;
    const playedPercent = duration ? (current / duration) * 100 : 0;
    playedBar.style.width = playedPercent + '%';

    // buffered
    try {
      const b = video.buffered;
      if (b.length) {
        const end = b.end(b.length-1);
        const bufPercent = duration ? (end / duration) * 100 : 0;
        bufferedBar.style.width = bufPercent + '%';
      }
    } catch(e){/* ignore */}

    timeEl.textContent = `${formatTime(current)} / ${formatTime(duration)}`;
  }
  video.addEventListener('timeupdate', refreshProgress);
  video.addEventListener('progress', refreshProgress);
  video.addEventListener('loadedmetadata', refreshProgress);
  video.addEventListener('loadeddata', refreshProgress);

  // Seek by clicking progress bar
  progressBar.addEventListener('click', (e)=>{
    const rect = progressBar.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const pct = x / rect.width;
    if (video.duration) video.currentTime = pct * video.duration;
    refreshProgress();
  });

  // Fullscreen
  function isFullscreen(){
    return document.fullscreenElement === videoWrap || document.webkitFullscreenElement === videoWrap;
  }
  fullscreenBtn.addEventListener('click', ()=>{
    if (!isFullscreen()){
      if (videoWrap.requestFullscreen) videoWrap.requestFullscreen();
      else if (videoWrap.webkitRequestFullscreen) videoWrap.webkitRequestFullscreen();
      videoWrap.classList.add('fullscreen');
    } else {
      if (document.exitFullscreen) document.exitFullscreen();
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      videoWrap.classList.remove('fullscreen');
    }
  });
  document.addEventListener('fullscreenchange', ()=>{
    if (!isFullscreen()) videoWrap.classList.remove('fullscreen');
  });

  // Settings / Quality menu
  function closeQuality(){
    qualityMenu.style.display = 'none';
    settingsBtn.setAttribute('aria-expanded','false');
    qualityMenu.setAttribute('aria-hidden','true');
  }
  function openQuality(){
    qualityMenu.style.display = 'block';
    settingsBtn.setAttribute('aria-expanded','true');
    qualityMenu.setAttribute('aria-hidden','false');
  }
  settingsBtn.addEventListener('click', (e)=>{
    const visible = qualityMenu.style.display === 'block';
    if (visible) closeQuality(); else openQuality();
  });
  document.addEventListener('click', (e)=>{
    if (!qualityMenu.contains(e.target) && e.target !== settingsBtn) closeQuality();
  });

  // Quality switching: keep playback position and playing state
  qualityOptions.forEach(opt=>{
    opt.addEventListener('click', ()=>{
      const src = opt.getAttribute('data-src');
      // mark active
      qualityOptions.forEach(o=>o.classList.remove('active'));
      opt.classList.add('active');

      if (!src) {
        // If no URL provided, just display a quick flash (placeholder)
        opt.classList.add('active');
        closeQuality();
        return;
      }

      const wasPlaying = !video.paused;
      const currentTime = video.currentTime || 0;
      // swap source
      const sourceEl = video.querySelector('source');
      sourceEl.src = src;
      video.load();
      // restore time if possible (some servers prevent it)
      video.addEventListener('loadedmetadata', function restore(){
        video.currentTime = Math.min(currentTime, video.duration || currentTime);
        if (wasPlaying) video.play();
        video.removeEventListener('loadedmetadata', restore);
      });
      closeQuality();
    });
  });

  // keyboard shortcuts (compact broadcast vibe)
  window.addEventListener('keydown', (e)=>{
    if (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA') return;
    switch(e.key){
      case ' ':
        e.preventDefault();
        if (video.paused) video.play(); else video.pause();
        updatePlayButton();
        break;
      case 'ArrowRight':
        video.currentTime = Math.min(video.duration || Infinity, video.currentTime + 10);
        break;
      case 'ArrowLeft':
        video.currentTime = Math.max(0, video.currentTime - 10);
        break;
      case 'm':
      case 'M':
        video.muted = !video.muted;
        updateMuteButton();
        break;
      case 'f':
      case 'F':
        fullscreenBtn.click();
        break;
    }
  });

  // initial quality mark (first with data-src assumed)
  (function initQualityMark(){
    let firstMarked = false;
    qualityOptions.forEach(o=>{
      if (!firstMarked && o.getAttribute('data-src')) {
        o.classList.add('active');
        firstMarked = true;
      }
    });
  })();

  // Keep the controls small & subtle: hide after inactivity (broadcast feel)
  let controlsTimeout;
  function showControls(){
    document.getElementById('controls').style.opacity = '1';
    document.getElementById('controls').style.pointerEvents = 'auto';
    clearTimeout(controlsTimeout);
    controlsTimeout = setTimeout(()=> {
      if (!video.paused) {
        document.getElementById('controls').style.opacity = '0';
        document.getElementById('controls').style.pointerEvents = 'none';
      }
    }, 2800);
  }
  ['mousemove','touchstart','click','keydown'].forEach(ev=>{
    document.addEventListener(ev, showControls, {passive:true});
  });
  // show initially
  showControls();

})();
