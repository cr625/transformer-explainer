// Token lanes follow a recipient word across the two recorded block outputs.
// Arrows show assignments at block 17. Later readouts compare runs at the same recipient position.
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  function svg(tag, attrs, text) {
    const element = document.createElementNS(NS, tag);
    for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, value);
    if (text !== undefined) element.textContent = text;
    return element;
  }
  function label(x, y, text, style) {
    return svg('text', {x, y, class: style}, text);
  }
  function box(x, y, width, height, style, rx = 0) {
    return svg('rect', {x, y, width, height, rx, class: style});
  }
  function line(x1, y1, x2, y2, style) {
    return svg('line', {x1, y1, x2, y2, class: style});
  }
  const amount = value => value === 0 ? '0' : value.toFixed(3);
  function html(tag, style, text) {
    const element = document.createElement(tag);
    element.className = style;
    if (text !== undefined) element.textContent = text;
    return element;
  }
  // Both patches share the overview scale. The one-word patch also magnifies the changes at the following words.
  const overviewLimit = 120, detailLimit = 3;

  function rmsBar(block, value, limit) {
    const bar = html('div','bpd-rms-bar');
    bar.dataset.block = block;
    bar.dataset.rms = value;
    bar.setAttribute('role','img');
    bar.setAttribute('aria-label','Block ' + block + ', ' + amount(value) + ' RMS on a 0–' + limit + ' scale');
    const fill = html('span','bpd-rms-fill');
    fill.style.width = (100 * value / limit) + '%';
    bar.append(fill, html('span','bpd-rms-value',amount(value)));
    return bar;
  }

  function followingDetail(rows) {
    const detail = html('figure','bpd-zoom');
    const caption = html('figcaption','');
    caption.append(html('strong','','Following words after block 18'),html('span','','Close-up · 0–' + detailLimit + ' RMS'));
    detail.append(caption);
    const copyPosition = rows.find(row => row.copied).position;
    for (const row of rows.filter(row => row.position > copyPosition)) {
      const lane = html('div','bpd-zoom-row');
      lane.dataset.position = row.position;
      lane.append(html('strong','',row.word), rmsBar(18, row.afterBlock, detailLimit));
      detail.append(lane);
    }
    return detail;
  }

  function wordDiagram(rows, step) {
    const diagram = html('div','bpd-relation');
    const table = html('table','bpd-relation-lanes');
    table.setAttribute('aria-label','Donor and recipient words at the same positions, with differences from the unpatched recipient');
    const heading = table.createTHead().insertRow();
    for (const title of ['Donor word','Recipient word','Difference from the unpatched state']) {
      const th = html('th','',title);
      th.scope = 'col';
      heading.append(th);
    }
    const chartHead = heading.cells[2];
    if (step > 0) {
      chartHead.replaceChildren(html('div','',chartHead.textContent));
      const key = html('div','bpd-bar-key');
      key.append(html('span','bpd-key-copy','Block 17'));
      if (step === 2) key.append(html('span','bpd-key-next','Block 18'));
      chartHead.append(key,html('small','bpd-axis-note','0–' + overviewLimit + ' RMS'));
    }
    const body = table.createTBody();
    for (const row of rows) {
      const lane = body.insertRow();
      lane.dataset.position = row.position;
      lane.dataset.token = row.word;
      const donor = lane.insertCell();
      donor.className = 'bpd-donor-word';
      const recipient = html('th','bpd-recipient-word');
      recipient.scope = 'row';
      const position = html('small','bpd-word-index',row.position);
      position.setAttribute('aria-label','Token position ' + row.position);
      const source = html('div','bpd-source-line');
      source.append(html('span','bpd-token',row.source));
      donor.append(position, source);
      recipient.append(html('span','bpd-token',row.word));
      if (row.copied && step > 0) {
        lane.className = 'bpd-assignment';
        const arrow = html('span','bpd-assignment-arrow');
        arrow.setAttribute('role','img');
        arrow.setAttribute('aria-label','copies all 2,560 values into');
        source.append(arrow);
      }
      lane.append(recipient);
      const reading = lane.insertCell();
      reading.className = 'bpd-rms-cell';
      if (step === 0) reading.append(html('span','bpd-zero','Original state'));
      else if (row.atCopy === 0 && (step === 1 || row.afterBlock === 0)) {
        reading.append(html('span','bpd-zero',step === 1 ? '0' : '0 at both blocks'));
      } else {
        reading.append(rmsBar(17,row.atCopy,overviewLimit));
        if (step === 2) reading.append(rmsBar(18,row.afterBlock,overviewLimit));
      }
    }
    diagram.append(table);
    return diagram;
  }
  function spanLandscape(rows, step) {
    const image = svg('svg', {class:'bpd-landscape',viewBox:'0 0 960 374',role:'img'});
    const active = step > 0;
    image.setAttribute('aria-label', 'Block 17, two aligned copies. ' + rows.map(row => {
      if (!row.copied) return row.word + ', position ' + row.position + ', unchanged.';
      return 'Position ' + row.position + ', ' + row.source + ' into ' + row.word +
        (active ? ', RMS change ' + amount(row.atCopy) + '.' : ', before copying.');
    }).join(' '));
    image.append(box(86,0,360,368,'bpd-stage-copy',8),box(461,0,499,368,'bpd-stage-readout',8));
    image.append(label(8,35,'Position','bpd-sub'),
      label(110,32,'Source sentence','bpd-heading'),label(110,57,'Donor states at block 17','bpd-sub'),
      label(486,32,'Recipient sentence','bpd-heading'),label(486,57,'Wording stays fixed','bpd-sub'),
      label(743,32,'State change','bpd-heading'),label(743,57,'Full-state RMS','bpd-sub'));
    rows.forEach((row,i) => {
      const y = 96 + i*47;
      const lane = svg('g', {'data-token':row.word,'data-position':row.position});
      lane.append(label(13,y+6,row.position,'bpd-position'));
      if (row.copied) {
        lane.setAttribute('data-source',row.source);
        lane.append(box(107,y-15,115,31,'bpd-donor-pill',15),label(122,y+6,row.source,'bpd-donor-label'));
      } else {
        lane.append(label(120,y+6,row.source,'bpd-context-word'));
      }
      if (active && row.copied) {
        lane.append(line(223,y,472,y,'bpd-wire'),
          svg('path',{d:'M 466 '+(y-6)+' l 11 6 -11 6 z',class:'bpd-copied'}),
          box(268,y-12,151,23,'bpd-stage-copy'),
          label(278,y+5,'Copy 2,560 values','bpd-donor-caption'));
      }
      lane.append(label(487,y+6,row.word,row.copied?'bpd-word bpd-site':'bpd-context-word'));
      const value = active && row.copied ? amount(row.atCopy) : '0';
      lane.append(label(744,y+6,value,active && row.copied?'bpd-measure bpd-site':'bpd-value'),
        label(834,y+6,active && row.copied?'Copied':'Original','bpd-sub'));
      image.append(lane);
    });
    return image;
  }
  function spanPortrait(rows, step) {
    const diagram = html('div','bpd-portrait');
    const table = html('table','bpd-mobile-lanes bpd-mobile-span');
    table.setAttribute('aria-label','Block 17. Source word, fixed recipient word, and full-state RMS change.');
    const head = table.createTHead().insertRow(), body = table.createTBody();
    for (const title of ['Source','Recipient','RMS change']) {
      const th = html('th','',title); th.scope='col'; head.append(th);
    }
    for (const row of rows) {
      const tr = body.insertRow();
      tr.dataset.position = row.position;
      const donor = html('th',''); donor.scope='row';
      donor.append(html('small','bpd-mobile-position','Pos. '+row.position),document.createTextNode(row.source));
      if (step && row.copied) donor.append(html('span','bpd-mobile-arrow',' →'));
      tr.append(donor);
      const recipient = tr.insertCell(); recipient.textContent=row.word;
      const delta = tr.insertCell();
      delta.append(html('strong','',step && row.copied ? amount(row.atCopy) : '0'),
        html('small','',step && row.copied?'Copied':'Original'));
      if (row.copied && step) tr.className='bpd-mobile-site';
    }
    diagram.append(table);
    return diagram;
  }
  window.drawGemmaPatchDiagram = function drawGemmaPatchDiagram(host, step, measurements, span = false) {
    host.classList.add('book-patch-diagram');
    if (span && step < 2) {
      host.replaceChildren(spanLandscape(measurements,step),spanPortrait(measurements,step));
      return;
    }
    const diagram = wordDiagram(measurements,Math.min(step,2));
    if (!span && step === 2) diagram.append(followingDetail(measurements));
    host.replaceChildren(diagram);
  };
})();
