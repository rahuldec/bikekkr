// The photo button: the picture on screen, with the place and the address under it, to share or to save.
const NAME = 'brahma-sarovar.jpg';
export function camera($, place) {
  let file = null, url = null;
  $('photo').onclose = () => $('view').focus(); $('photoshut').onclick = () => $('photo').close();
  $('share').onclick = () => navigator.share({ files: [file], title: 'Kurukshetra by bike' }).catch(() => {});      // closing the share sheet is not an error
  return function snap(view) {                                // call it right after a frame is drawn, before the browser clears it
    const strip = Math.round(Math.max(view.width, view.height) * .055), c = document.createElement('canvas'); c.width = view.width; c.height = view.height + strip; const g = c.getContext('2d'); g.drawImage(view, 0, 0);
    g.fillStyle = '#8c3b22'; g.fillRect(0, view.height, c.width, strip); g.fillStyle = '#fff'; g.textBaseline = 'middle'; const y = view.height + strip * .54, pad = strip * .4, px = Math.min(strip * .46, c.width * .034);
    g.font = `700 ${px}px Mukta, sans-serif`; g.fillText(place(), pad, y, c.width * .56); g.font = `500 ${px * .85}px Mukta, sans-serif`; g.textAlign = 'right'; g.fillText(location.host, c.width - pad, y, c.width * .36);
    c.toBlob(blob => {
      if (!blob) return; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(blob); file = new File([blob], NAME, { type: 'image/jpeg' });
      $('shot').src = $('savephoto').href = url; $('savephoto').download = NAME; $('share').hidden = !navigator.canShare?.({ files: [file] }); if (!$('photo').open) $('photo').showModal();
    }, 'image/jpeg', .92);
  };
}
