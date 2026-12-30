/* ভোট প্রচার — cuts the person out of a photo, on the phone itself. Nothing is uploaded, nothing comes from another website.
   Model: MediaPipe Selfie Segmentation (Google, Apache License 2.0), weights in assets/cutout.bin; the small runner below is our own.
   VPCUT.cut(img, opt) -> Promise<{canvas, share}>   the person with a transparent background, same size as the photo (at most opt.max px)
   VPCUT.png(img)      -> Promise<string>            the same, cropped to the person, as a PNG data URL
   Both fail with Error("no person") when no person is found. */
(function () {
  "use strict";
  var G = {"in":0,"out":249,"ops":[{"k":"CONV_2D","o":3,"s":[1,128,128,16],"i":[0],"w":{"o":0,"n":432,"s":[16,3,3,3]},"b":{"o":432,"n":16,"s":[16]},"st":2,"same":1,"act":0,"dil":1},{"k":"HARD_SWISH","o":4,"s":[1,128,128,16],"i":[3]},{"k":"CONV_2D","o":7,"s":[1,128,128,16],"i":[4],"w":{"o":448,"n":256,"s":[16,1,1,16]},"b":{"o":704,"n":16,"s":[16]},"st":1,"same":1,"act":0,"dil":1},{"k":"RELU","o":8,"s":[1,128,128,16],"i":[7]},{"k":"DEPTHWISE_CONV_2D","o":11,"s":[1,64,64,16],"i":[8],"w":{"o":720,"n":144,"s":[1,3,3,16]},"b":{"o":864,"n":16,"s":[16]},"st":2,"same":1,"act":0,"dil":1},{"k":"RELU","o":12,"s":[1,64,64,16],"i":[11]},{"k":"AVERAGE_POOL_2D","o":13,"s":[1,1,1,16],"i":[12],"f":[64,64,64,1]},{"k":"CONV_2D","o":16,"s":[1,1,1,8],"i":[13],"w":{"o":880,"n":128,"s":[8,1,1,16]},"b":{"o":1008,"n":8,"s":[8]},"st":1,"same":0,"act":0,"dil":1},{"k":"RELU","o":17,"s":[1,1,1,8],"i":[16]},{"k":"CONV_2D","o":20,"s":[1,1,1,16],"i":[17],"w":{"o":1016,"n":128,"s":[16,1,1,8]},"b":{"o":1144,"n":16,"s":[16]},"st":1,"same":0,"act":0,"dil":1},{"k":"LOGISTIC","o":21,"s":[1,1,1,16],"i":[20]},{"k":"MUL","o":22,"s":[1,64,64,16],"i":[12,21],"act":0},{"k":"CONV_2D","o":25,"s":[1,64,64,16],"i":[22],"w":{"o":1160,"n":256,"s":[16,1,1,16]},"b":{"o":1416,"n":16,"s":[16]},"st":1,"same":1,"act":0,"dil":1},{"k":"CONV_2D","o":28,"s":[1,64,64,72],"i":[25],"w":{"o":1432,"n":1152,"s":[72,1,1,16]},"b":{"o":2584,"n":72,"s":[72]},"st":1,"same":1,"act":0,"dil":1},{"k":"RELU","o":29,"s":[1,64,64,72],"i":[28]},{"k":"DEPTHWISE_CONV_2D","o":32,"s":[1,32,32,72],"i":[29],"w":{"o":2656,"n":648,"s":[1,3,3,72]},"b":{"o":3304,"n":72,"s":[72]},"st":2,"same":1,"act":0,"dil":1},{"k":"RELU","o":33,"s":[1,32,32,72],"i":[32]},{"k":"CONV_2D","o":36,"s":[1,32,32,24],"i":[33],"w":{"o":3376,"n":1728,"s":[24,1,1,72]},"b":{"o":5104,"n":24,"s":[24]},"st":1,"same":1,"act":0,"dil":1},{"k":"CONV_2D","o":39,"s":[1,32,32,88],"i":[36],"w":{"o":5128,"n":2112,"s":[88,1,1,24]},"b":{"o":7240,"n":88,"s":[88]},"st":1,"same":1,"act":0,"dil":1},{"k":"RELU","o":40,"s":[1,32,32,88],"i":[39]},{"k":"DEPTHWISE_CONV_2D","o":43,"s":[1,32,32,88],"i":[40],"w":{"o":7328,"n":792,"s":[1,3,3,88]},"b":{"o":8120,"n":88,"s":[88]},"st":1,"same":1,"act":0,"dil":1},{"k":"RELU","o":44,"s":[1,32,32,88],"i":[43]},{"k":"CONV_2D","o":47,"s":[1,32,32,24],"i":[44],"w":{"o":8208,"n":2112,"s":[24,1,1,88]},"b":{"o":10320,"n":24,"s":[24]},"st":1,"same":1,"act":0,"dil":1},{"k":"ADD","o":48,"s":[1,32,32,24],"i":[47,36],"act":0},{"k":"CONV_2D","o":51,"s":[1,32,32,96],"i":[48],"w":{"o":10344,"n":2304,"s":[96,1,1,24]},"b":{"o":12648,"n":96,"s":[96]},"st":1,"same":1,"act":0,"dil":1},{"k":"HARD_SWISH","o":52,"s":[1,32,32,96],"i":[51]},{"k":"DEPTHWISE_CONV_2D","o":55,"s":[1,16,16,96],"i":[52],"w":{"o":12744,"n":2400,"s":[1,5,5,96]},"b":{"o":15144,"n":96,"s":[96]},"st":2,"same":1,"act":0,"dil":1},{"k":"HARD_SWISH","o":56,"s":[1,16,16,96],"i":[55]},{"k":"AVERAGE_POOL_2D","o":57,"s":[1,1,1,96],"i":[56],"f":[16,16,16,1]},{"k":"CONV_2D","o":60,"s":[1,1,1,24],"i":[57],"w":{"o":15240,"n":2304,"s":[24,1,1,96]},"b":{"o":17544,"n":24,"s":[24]},"st":1,"same":0,"act":0,"dil":1},{"k":"RELU","o":61,"s":[1,1,1,24],"i":[60]},{"k":"CONV_2D","o":64,"s":[1,1,1,96],"i":[61],"w":{"o":17568,"n":2304,"s":[96,1,1,24]},"b":{"o":19872,"n":96,"s":[96]},"st":1,"same":0,"act":0,"dil":1},{"k":"LOGISTIC","o":65,"s":[1,1,1,96],"i":[64]},{"k":"MUL","o":66,"s":[1,16,16,96],"i":[56,65],"act":0},{"k":"CONV_2D","o":69,"s":[1,16,16,32],"i":[66],"w":{"o":19968,"n":3072,"s":[32,1,1,96]},"b":{"o":23040,"n":32,"s":[32]},"st":1,"same":1,"act":0,"dil":1},{"k":"CONV_2D","o":72,"s":[1,16,16,128],"i":[69],"w":{"o":23072,"n":4096,"s":[128,1,1,32]},"b":{"o":27168,"n":128,"s":[128]},"st":1,"same":1,"act":0,"dil":1},{"k":"HARD_SWISH","o":73,"s":[1,16,16,128],"i":[72]},{"k":"DEPTHWISE_CONV_2D","o":76,"s":[1,16,16,128],"i":[73],"w":{"o":27296,"n":3200,"s":[1,5,5,128]},"b":{"o":30496,"n":128,"s":[128]},"st":1,"same":1,"act":0,"dil":1},{"k":"HARD_SWISH","o":77,"s":[1,16,16,128],"i":[76]},{"k":"AVERAGE_POOL_2D","o":78,"s":[1,1,1,128],"i":[77],"f":[16,16,16,1]},{"k":"CONV_2D","o":81,"s":[1,1,1,32],"i":[78],"w":{"o":30624,"n":4096,"s":[32,1,1,128]},"b":{"o":34720,"n":32,"s":[32]},"st":1,"same":0,"act":0,"dil":1},{"k":"RELU","o":82,"s":[1,1,1,32],"i":[81]},{"k":"CONV_2D","o":85,"s":[1,1,1,128],"i":[82],"w":{"o":34752,"n":4096,"s":[128,1,1,32]},"b":{"o":38848,"n":128,"s":[128]},"st":1,"same":0,"act":0,"dil":1},{"k":"LOGISTIC","o":86,"s":[1,1,1,128],"i":[85]},{"k":"MUL","o":87,"s":[1,16,16,128],"i":[77,86],"act":0},{"k":"CONV_2D","o":90,"s":[1,16,16,32],"i":[87],"w":{"o":38976,"n":4096,"s":[32,1,1,128]},"b":{"o":43072,"n":32,"s":[32]},"st":1,"same":1,"act":0,"dil":1},{"k":"ADD","o":91,"s":[1,16,16,32],"i":[90,69],"act":0},{"k":"CONV_2D","o":94,"s":[1,16,16,128],"i":[91],"w":{"o":43104,"n":4096,"s":[128,1,1,32]},"b":{"o":47200,"n":128,"s":[128]},"st":1,"same":1,"act":0,"dil":1},{"k":"HARD_SWISH","o":95,"s":[1,16,16,128],"i":[94]},{"k":"DEPTHWISE_CONV_2D","o":98,"s":[1,16,16,128],"i":[95],"w":{"o":47328,"n":3200,"s":[1,5,5,128]},"b":{"o":50528,"n":128,"s":[128]},"st":1,"same":1,"act":0,"dil":1},{"k":"HARD_SWISH","o":99,"s":[1,16,16,128],"i":[98]},{"k":"AVERAGE_POOL_2D","o":100,"s":[1,1,1,128],"i":[99],"f":[16,16,16,1]},{"k":"CONV_2D","o":103,"s":[1,1,1,32],"i":[100],"w":{"o":50656,"n":4096,"s":[32,1,1,128]},"b":{"o":54752,"n":32,"s":[32]},"st":1,"same":0,"act":0,"dil":1},{"k":"RELU","o":104,"s":[1,1,1,32],"i":[103]},{"k":"CONV_2D","o":107,"s":[1,1,1,128],"i":[104],"w":{"o":54784,"n":4096,"s":[128,1,1,32]},"b":{"o":58880,"n":128,"s":[128]},"st":1,"same":0,"act":0,"dil":1},{"k":"LOGISTIC","o":108,"s":[1,1,1,128],"i":[107]},{"k":"MUL","o":109,"s":[1,16,16,128],"i":[99,108],"act":0},{"k":"CONV_2D","o":112,"s":[1,16,16,32],"i":[109],"w":{"o":59008,"n":4096,"s":[32,1,1,128]},"b":{"o":63104,"n":32,"s":[32]},"st":1,"same":1,"act":0,"dil":1},{"k":"ADD","o":113,"s":[1,16,16,32],"i":[112,91],"act":0},{"k":"CONV_2D","o":116,"s":[1,16,16,96],"i":[113],"w":{"o":63136,"n":3072,"s":[96,1,1,32]},"b":{"o":66208,"n":96,"s":[96]},"st":1,"same":1,"act":0,"dil":1},{"k":"HARD_SWISH","o":117,"s":[1,16,16,96],"i":[116]},{"k":"DEPTHWISE_CONV_2D","o":120,"s":[1,16,16,96],"i":[117],"w":{"o":66304,"n":2400,"s":[1,5,5,96]},"b":{"o":68704,"n":96,"s":[96]},"st":1,"same":1,"act":0,"dil":1},{"k":"HARD_SWISH","o":121,"s":[1,16,16,96],"i":[120]},{"k":"AVERAGE_POOL_2D","o":122,"s":[1,1,1,96],"i":[121],"f":[16,16,16,1]},{"k":"CONV_2D","o":125,"s":[1,1,1,24],"i":[122],"w":{"o":68800,"n":2304,"s":[24,1,1,96]},"b":{"o":71104,"n":24,"s":[24]},"st":1,"same":0,"act":0,"dil":1},{"k":"RELU","o":126,"s":[1,1,1,24],"i":[125]},{"k":"CONV_2D","o":129,"s":[1,1,1,96],"i":[126],"w":{"o":71128,"n":2304,"s":[96,1,1,24]},"b":{"o":73432,"n":96,"s":[96]},"st":1,"same":0,"act":0,"dil":1},{"k":"LOGISTIC","o":130,"s":[1,1,1,96],"i":[129]},{"k":"MUL","o":131,"s":[1,16,16,96],"i":[121,130],"act":0},{"k":"CONV_2D","o":134,"s":[1,16,16,32],"i":[131],"w":{"o":73528,"n":3072,"s":[32,1,1,96]},"b":{"o":76600,"n":32,"s":[32]},"st":1,"same":1,"act":0,"dil":1},{"k":"ADD","o":135,"s":[1,16,16,32],"i":[134,113],"act":0},{"k":"CONV_2D","o":138,"s":[1,16,16,96],"i":[135],"w":{"o":76632,"n":3072,"s":[96,1,1,32]},"b":{"o":79704,"n":96,"s":[96]},"st":1,"same":1,"act":0,"dil":1},{"k":"HARD_SWISH","o":139,"s":[1,16,16,96],"i":[138]},{"k":"DEPTHWISE_CONV_2D","o":142,"s":[1,16,16,96],"i":[139],"w":{"o":79800,"n":2400,"s":[1,5,5,96]},"b":{"o":82200,"n":96,"s":[96]},"st":1,"same":1,"act":0,"dil":1},{"k":"HARD_SWISH","o":143,"s":[1,16,16,96],"i":[142]},{"k":"AVERAGE_POOL_2D","o":144,"s":[1,1,1,96],"i":[143],"f":[16,16,16,1]},{"k":"CONV_2D","o":147,"s":[1,1,1,24],"i":[144],"w":{"o":82296,"n":2304,"s":[24,1,1,96]},"b":{"o":84600,"n":24,"s":[24]},"st":1,"same":0,"act":0,"dil":1},{"k":"RELU","o":148,"s":[1,1,1,24],"i":[147]},{"k":"CONV_2D","o":151,"s":[1,1,1,96],"i":[148],"w":{"o":84624,"n":2304,"s":[96,1,1,24]},"b":{"o":86928,"n":96,"s":[96]},"st":1,"same":0,"act":0,"dil":1},{"k":"LOGISTIC","o":152,"s":[1,1,1,96],"i":[151]},{"k":"MUL","o":153,"s":[1,16,16,96],"i":[143,152],"act":0},{"k":"CONV_2D","o":156,"s":[1,16,16,32],"i":[153],"w":{"o":87024,"n":3072,"s":[32,1,1,96]},"b":{"o":90096,"n":32,"s":[32]},"st":1,"same":1,"act":0,"dil":1},{"k":"ADD","o":157,"s":[1,16,16,32],"i":[156,135],"act":0},{"k":"AVERAGE_POOL_2D","o":158,"s":[1,1,1,32],"i":[157],"f":[16,16,16,1]},{"k":"CONV_2D","o":161,"s":[1,16,16,128],"i":[157],"w":{"o":90128,"n":4096,"s":[128,1,1,32]},"b":{"o":94224,"n":128,"s":[128]},"st":1,"same":0,"act":0,"dil":1},{"k":"CONV_2D","o":164,"s":[1,1,1,128],"i":[158],"w":{"o":94352,"n":4096,"s":[128,1,1,32]},"b":{"o":98448,"n":128,"s":[128]},"st":1,"same":0,"act":0,"dil":1},{"k":"RELU","o":165,"s":[1,16,16,128],"i":[161]},{"k":"LOGISTIC","o":166,"s":[1,1,1,128],"i":[164]},{"k":"MUL","o":167,"s":[1,16,16,128],"i":[165,166],"act":0},{"k":"RESIZE_BILINEAR","o":169,"s":[1,32,32,128],"i":[167],"ac":0,"hp":1},{"k":"CONV_2D","o":172,"s":[1,32,32,24],"i":[169],"w":{"o":98576,"n":3072,"s":[24,1,1,128]},"b":{"o":101648,"n":24,"s":[24]},"st":1,"same":0,"act":0,"dil":1},{"k":"ADD","o":173,"s":[1,32,32,24],"i":[48,172],"act":0},{"k":"AVERAGE_POOL_2D","o":174,"s":[1,1,1,24],"i":[173],"f":[32,32,32,1]},{"k":"CONV_2D","o":177,"s":[1,1,1,24],"i":[174],"w":{"o":101672,"n":576,"s":[24,1,1,24]},"b":{"o":102248,"n":24,"s":[24]},"st":1,"same":0,"act":0,"dil":1},{"k":"RELU","o":178,"s":[1,1,1,24],"i":[177]},{"k":"CONV_2D","o":181,"s":[1,1,1,24],"i":[178],"w":{"o":102272,"n":576,"s":[24,1,1,24]},"b":{"o":102848,"n":24,"s":[24]},"st":1,"same":0,"act":0,"dil":1},{"k":"LOGISTIC","o":182,"s":[1,1,1,24],"i":[181]},{"k":"MUL","o":183,"s":[1,32,32,24],"i":[48,182],"act":0},{"k":"ADD","o":184,"s":[1,32,32,24],"i":[183,172],"act":0},{"k":"CONV_2D","o":187,"s":[1,32,32,24],"i":[184],"w":{"o":102872,"n":576,"s":[24,1,1,24]},"b":{"o":103448,"n":24,"s":[24]},"st":1,"same":0,"act":0,"dil":1},{"k":"RELU","o":188,"s":[1,32,32,24],"i":[187]},{"k":"DEPTHWISE_CONV_2D","o":191,"s":[1,32,32,24],"i":[188],"w":{"o":103472,"n":216,"s":[1,3,3,24]},"b":{"o":103688,"n":24,"s":[24]},"st":1,"same":1,"act":0,"dil":1},{"k":"RELU","o":192,"s":[1,32,32,24],"i":[191]},{"k":"ADD","o":193,"s":[1,32,32,24],"i":[188,192],"act":0},{"k":"RESIZE_BILINEAR","o":195,"s":[1,64,64,24],"i":[193],"ac":0,"hp":1},{"k":"CONV_2D","o":198,"s":[1,64,64,16],"i":[195],"w":{"o":103712,"n":384,"s":[16,1,1,24]},"b":{"o":104096,"n":16,"s":[16]},"st":1,"same":0,"act":0,"dil":1},{"k":"ADD","o":199,"s":[1,64,64,16],"i":[25,198],"act":0},{"k":"AVERAGE_POOL_2D","o":200,"s":[1,1,1,16],"i":[199],"f":[64,64,64,1]},{"k":"CONV_2D","o":203,"s":[1,1,1,16],"i":[200],"w":{"o":104112,"n":256,"s":[16,1,1,16]},"b":{"o":104368,"n":16,"s":[16]},"st":1,"same":0,"act":0,"dil":1},{"k":"RELU","o":204,"s":[1,1,1,16],"i":[203]},{"k":"CONV_2D","o":207,"s":[1,1,1,16],"i":[204],"w":{"o":104384,"n":256,"s":[16,1,1,16]},"b":{"o":104640,"n":16,"s":[16]},"st":1,"same":0,"act":0,"dil":1},{"k":"LOGISTIC","o":208,"s":[1,1,1,16],"i":[207]},{"k":"MUL","o":209,"s":[1,64,64,16],"i":[25,208],"act":0},{"k":"ADD","o":210,"s":[1,64,64,16],"i":[209,198],"act":0},{"k":"CONV_2D","o":213,"s":[1,64,64,16],"i":[210],"w":{"o":104656,"n":256,"s":[16,1,1,16]},"b":{"o":104912,"n":16,"s":[16]},"st":1,"same":0,"act":0,"dil":1},{"k":"RELU","o":214,"s":[1,64,64,16],"i":[213]},{"k":"DEPTHWISE_CONV_2D","o":217,"s":[1,64,64,16],"i":[214],"w":{"o":104928,"n":144,"s":[1,3,3,16]},"b":{"o":105072,"n":16,"s":[16]},"st":1,"same":1,"act":0,"dil":1},{"k":"RELU","o":218,"s":[1,64,64,16],"i":[217]},{"k":"ADD","o":219,"s":[1,64,64,16],"i":[214,218],"act":0},{"k":"RESIZE_BILINEAR","o":221,"s":[1,128,128,16],"i":[219],"ac":0,"hp":1},{"k":"CONV_2D","o":224,"s":[1,128,128,16],"i":[221],"w":{"o":105088,"n":256,"s":[16,1,1,16]},"b":{"o":105344,"n":16,"s":[16]},"st":1,"same":0,"act":0,"dil":1},{"k":"ADD","o":225,"s":[1,128,128,16],"i":[4,224],"act":0},{"k":"AVERAGE_POOL_2D","o":226,"s":[1,1,1,16],"i":[225],"f":[128,128,128,1]},{"k":"CONV_2D","o":229,"s":[1,1,1,16],"i":[226],"w":{"o":105360,"n":256,"s":[16,1,1,16]},"b":{"o":105616,"n":16,"s":[16]},"st":1,"same":0,"act":0,"dil":1},{"k":"RELU","o":230,"s":[1,1,1,16],"i":[229]},{"k":"CONV_2D","o":233,"s":[1,1,1,16],"i":[230],"w":{"o":105632,"n":256,"s":[16,1,1,16]},"b":{"o":105888,"n":16,"s":[16]},"st":1,"same":0,"act":0,"dil":1},{"k":"LOGISTIC","o":234,"s":[1,1,1,16],"i":[233]},{"k":"MUL","o":235,"s":[1,128,128,16],"i":[4,234],"act":0},{"k":"ADD","o":236,"s":[1,128,128,16],"i":[235,224],"act":0},{"k":"CONV_2D","o":239,"s":[1,128,128,16],"i":[236],"w":{"o":105904,"n":256,"s":[16,1,1,16]},"b":{"o":106160,"n":16,"s":[16]},"st":1,"same":0,"act":0,"dil":1},{"k":"RELU","o":240,"s":[1,128,128,16],"i":[239]},{"k":"DEPTHWISE_CONV_2D","o":243,"s":[1,128,128,16],"i":[240],"w":{"o":106176,"n":144,"s":[1,3,3,16]},"b":{"o":106320,"n":16,"s":[16]},"st":1,"same":1,"act":0,"dil":1},{"k":"RELU","o":244,"s":[1,128,128,16],"i":[243]},{"k":"ADD","o":245,"s":[1,128,128,16],"i":[240,244],"act":0},{"k":"TCONV","o":248,"s":[1,256,256,1],"i":[245],"w":{"o":106336,"n":64,"s":[1,2,2,16]},"b":{"o":106400,"n":1,"s":[1]}},{"k":"LOGISTIC","o":249,"s":[1,256,256,1],"i":[248]}]};
  var here = (document.currentScript && document.currentScript.src || "assets/cutout.js").replace(/cutout\.js.*$/, "");
  var wP = null;
  function weights() {
    return wP = wP || fetch(here + "cutout.bin?v=1").then(function (r) { if (!r.ok) throw new Error("load"); return r.arrayBuffer(); }).then(function (b) {
      var h = new Uint16Array(b), f = new Float32Array(h.length);   // half floats
      for (var i = 0; i < h.length; i++) { var s = h[i] & 0x8000 ? -1 : 1, e = h[i] >> 10 & 31, m = h[i] & 1023; f[i] = e ? s * Math.pow(2, e - 25) * (1024 + m) : s * m * Math.pow(2, -24); }
      return f;
    }).catch(function (e) { wP = null; throw e; });
  }
  var pause = function () { return new Promise(function (r) { setTimeout(r, 0); }); };
  function conv(x, si, so, w, b, ks, st) {
    var ih = si[1], iw = si[2], ic = si[3], oh = so[1], ow = so[2], oc = so[3], o = new Float32Array(oh * ow * oc), kh = ks[1], kw = ks[2];
    var pt = Math.max(0, (oh - 1) * st + kh - ih) >> 1, pl = Math.max(0, (ow - 1) * st + kw - iw) >> 1, n = kh * kw * ic, p = 0;
    if (kh === 1 && kw === 1 && st === 1) {
      for (var q = 0, e = ih * iw * ic; q < e; q += ic) for (var c = 0, k = 0; c < oc; c++) { var s = b[c]; for (var i = 0; i < ic; i++) s += x[q + i] * w[k++]; o[p++] = s; }
      return o;
    }
    for (var y = 0; y < oh; y++) for (var X = 0; X < ow; X++) for (var c2 = 0; c2 < oc; c2++) {
      var s2 = b[c2];
      for (var ky = 0; ky < kh; ky++) { var yy = y * st - pt + ky; if (yy < 0 || yy >= ih) continue; for (var kx = 0; kx < kw; kx++) { var xx = X * st - pl + kx; if (xx < 0 || xx >= iw) continue; var a = (yy * iw + xx) * ic, z = c2 * n + (ky * kw + kx) * ic; for (var i2 = 0; i2 < ic; i2++) s2 += x[a + i2] * w[z + i2]; } }
      o[p++] = s2;
    }
    return o;
  }
  function dconv(x, si, so, w, b, ks, st) {
    var ih = si[1], iw = si[2], C = si[3], oh = so[1], ow = so[2], o = new Float32Array(oh * ow * C), kh = ks[1], kw = ks[2];
    var pt = Math.max(0, (oh - 1) * st + kh - ih) >> 1, pl = Math.max(0, (ow - 1) * st + kw - iw) >> 1;
    for (var y = 0; y < oh; y++) for (var X = 0; X < ow; X++) {
      var p = (y * ow + X) * C; for (var c = 0; c < C; c++) o[p + c] = b[c];
      for (var ky = 0; ky < kh; ky++) { var yy = y * st - pt + ky; if (yy < 0 || yy >= ih) continue; for (var kx = 0; kx < kw; kx++) { var xx = X * st - pl + kx; if (xx < 0 || xx >= iw) continue; var a = (yy * iw + xx) * C, z = (ky * kw + kx) * C; for (var c2 = 0; c2 < C; c2++) o[p + c2] += x[a + c2] * w[z + c2]; } }
    }
    return o;
  }
  function resize(x, si, so) {   // bilinear, half-pixel centres
    var ih = si[1], iw = si[2], C = si[3], oh = so[1], ow = so[2], o = new Float32Array(oh * ow * C), p = 0;
    for (var y = 0; y < oh; y++) {
      var fy = Math.max(0, (y + .5) * ih / oh - .5), y0 = Math.min(ih - 1, fy | 0), y1 = Math.min(ih - 1, y0 + 1), ty = fy - y0;
      for (var X = 0; X < ow; X++) {
        var fx = Math.max(0, (X + .5) * iw / ow - .5), x0 = Math.min(iw - 1, fx | 0), x1 = Math.min(iw - 1, x0 + 1), tx = fx - x0;
        var a = (y0 * iw + x0) * C, b = (y0 * iw + x1) * C, c = (y1 * iw + x0) * C, d = (y1 * iw + x1) * C;
        for (var k = 0; k < C; k++) o[p++] = (x[a + k] * (1 - tx) + x[b + k] * tx) * (1 - ty) + (x[c + k] * (1 - tx) + x[d + k] * tx) * ty;
      }
    }
    return o;
  }
  // rgb: Float32Array 256*256*3, values 0..1 -> person mask 256*256, values 0..1
  async function run(rgb, F) {
    var V = {}, S = {}, last = {}, w = function (r) { return F.subarray(r.o, r.o + r.n); };
    V[G.in] = rgb; S[G.in] = [1, 256, 256, 3];
    G.ops.forEach(function (o, k) { o.i.forEach(function (i) { last[i] = k; }); });
    for (var k = 0; k < G.ops.length; k++) {
      var o = G.ops[k], x = V[o.i[0]], si = S[o.i[0]], so = o.s, r, n, i;
      switch (o.k) {
        case "CONV_2D": r = conv(x, si, so, w(o.w), w(o.b), o.w.s, o.st); break;
        case "DEPTHWISE_CONV_2D": r = dconv(x, si, so, w(o.w), w(o.b), o.w.s, o.st); break;
        case "RELU": r = x; for (i = 0, n = r.length, r = last[o.i[0]] === k ? x : new Float32Array(x); i < n; i++) if (r[i] < 0) r[i] = 0; break;
        case "HARD_SWISH": r = new Float32Array(x.length); for (i = 0; i < r.length; i++) { var h = x[i] + 3; r[i] = h <= 0 ? 0 : h >= 6 ? x[i] : x[i] * h / 6; } break;
        case "LOGISTIC": r = new Float32Array(x.length); for (i = 0; i < r.length; i++) r[i] = 1 / (1 + Math.exp(-x[i])); break;
        case "AVERAGE_POOL_2D": n = si[3]; r = new Float32Array(n); for (i = 0; i < x.length; i++) r[i % n] += x[i]; for (i = 0; i < n; i++) r[i] /= x.length / n; break;
        case "ADD": case "MUL": {
          var a = x, b = V[o.i[1]]; if (a.length < b.length) { var t = a; a = b; b = t; } n = b.length; r = new Float32Array(a.length); var one = n === a.length;
          if (o.k === "ADD") for (i = 0; i < r.length; i++) r[i] = a[i] + b[one ? i : i % n]; else for (i = 0; i < r.length; i++) r[i] = a[i] * b[one ? i : i % n]; break; }
        case "RESIZE_BILINEAR": r = resize(x, si, so); break;
        case "TCONV": {
          var W = w(o.w), B = w(o.b)[0], iw = si[2], C = si[3]; r = new Float32Array(so[1] * so[2]);
          for (var y = 0; y < si[1]; y++) for (var X = 0; X < iw; X++) for (var q = 0; q < 4; q++) { var s = B; for (i = 0; i < C; i++) s += x[(y * iw + X) * C + i] * W[q * C + i]; r[(y * 2 + (q >> 1)) * so[2] + X * 2 + (q & 1)] = s; } break; }
      }
      V[o.o] = r; S[o.o] = so; o.i.forEach(function (i) { if (last[i] === k) delete V[i]; });
      if (k % 12 === 11) await pause();
    }
    return V[G.out];
  }
  // the mask of one part of the photo, drawn back at the size of that part
  async function mask(cv, bx, F) {
    var c = document.createElement("canvas"); c.width = c.height = 256; var g = c.getContext("2d", { willReadFrequently: true });
    // the photo keeps its shape: the empty strip is filled with the photo's own edge, as the model was made for whole pictures
    var k = 256 / Math.max(bx.w, bx.h), w = Math.round(bx.w * k), h = Math.round(bx.h * k), ox = (256 - w) >> 1, oy = 256 - h;
    g.fillStyle = "#808080"; g.fillRect(0, 0, 256, 256); g.imageSmoothingQuality = "high"; g.drawImage(cv, bx.x, bx.y, bx.w, bx.h, ox, oy, w, h);
    var d = g.getImageData(0, 0, 256, 256).data, x = new Float32Array(196608); for (var i = 0, j = 0; i < d.length; i += 4) { x[j++] = d[i] / 255; x[j++] = d[i + 1] / 255; x[j++] = d[i + 2] / 255; }
    var m = await run(x, F); return { m: m, ox: ox, oy: oy, w: w, h: h };
  }
  var at = function (M, u, v) { u = Math.max(0, Math.min(M.w - 1, u)); v = Math.max(0, Math.min(M.h - 1, v)); var x0 = u | 0, y0 = v | 0, x1 = Math.min(M.w - 1, x0 + 1), y1 = Math.min(M.h - 1, y0 + 1), a = u - x0, b = v - y0, f = function (X, Y) { return M.m[(Y + M.oy) * 256 + X + M.ox]; }; return (f(x0, y0) * (1 - a) + f(x1, y0) * a) * (1 - b) + (f(x0, y1) * (1 - a) + f(x1, y1) * a) * b; };
  function boxOf(M, th) { var a = M.w, b = M.h, c = -1, d = -1, n = 0; for (var y = 0; y < M.h; y++) for (var x = 0; x < M.w; x++) if (M.m[(y + M.oy) * 256 + x + M.ox] > th) { n++; if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; } return n ? { x: a, y: b, w: c - a + 1, h: d - b + 1, n: n / (M.w * M.h) } : null; }
  // only the biggest piece stays: other people and stray spots at the side go
  function biggest(p, W, H) {
    var lab = new Int32Array(W * H), best = 0, bn = 0, L = 0, q = new Int32Array(W * H);
    for (var s = 0; s < p.length; s++) if (p[s] > .5 && !lab[s]) { L++; var a = 0, b = 0; q[b++] = s; lab[s] = L; while (a < b) { var i = q[a++], x = i % W; if (x && !lab[i - 1] && p[i - 1] > .5) lab[q[b++] = i - 1] = L; if (x < W - 1 && !lab[i + 1] && p[i + 1] > .5) lab[q[b++] = i + 1] = L; if (i >= W && !lab[i - W] && p[i - W] > .5) lab[q[b++] = i - W] = L; if (i < W * (H - 1) && !lab[i + W] && p[i + W] > .5) lab[q[b++] = i + W] = L; } if (b > bn) { bn = b; best = L; } }
    if (L > 1) for (s = 0; s < p.length; s++) if (lab[s] && lab[s] !== best) p[s] = 0;
  }
  function blur(a, W, H, r) {   // mean over a (2r+1) square
    var t = new Float32Array(W * H), o = new Float32Array(W * H), x, y, s, n;
    for (y = 0; y < H; y++) { s = 0; n = 0; for (x = 0; x < Math.min(W, r); x++) { s += a[y * W + x]; n++; } for (x = 0; x < W; x++) { if (x + r < W) { s += a[y * W + x + r]; n++; } if (x - r - 1 >= 0) { s -= a[y * W + x - r - 1]; n--; } t[y * W + x] = s / n; } }
    for (x = 0; x < W; x++) { s = 0; n = 0; for (y = 0; y < Math.min(H, r); y++) { s += t[y * W + x]; n++; } for (y = 0; y < H; y++) { if (y + r < H) { s += t[(y + r) * W + x]; n++; } if (y - r - 1 >= 0) { s -= t[(y - r - 1) * W + x]; n--; } o[y * W + x] = s / n; } }
    return o;
  }
  // the rough edge follows the real edge of the photo (guided filter, He et al.)
  function refine(p, d, W, H, r, eps) {
    var N = W * H, I = new Float32Array(N), Ip = new Float32Array(N), II = new Float32Array(N), i, sum = null;
    for (var ch = 0; ch < 3; ch++) {
      for (i = 0; i < N; i++) { I[i] = d[i * 4 + ch] / 255; Ip[i] = I[i] * p[i]; II[i] = I[i] * I[i]; }
      var mI = blur(I, W, H, r), mp = blur(p, W, H, r), cIp = blur(Ip, W, H, r), cII = blur(II, W, H, r), a = new Float32Array(N), b = new Float32Array(N);
      for (i = 0; i < N; i++) { a[i] = (cIp[i] - mI[i] * mp[i]) / (cII[i] - mI[i] * mI[i] + eps); b[i] = mp[i] - a[i] * mI[i]; }
      a = blur(a, W, H, r); b = blur(b, W, H, r); sum = sum || new Float32Array(N); for (i = 0; i < N; i++) sum[i] += (a[i] * I[i] + b[i]) / 3;
    }
    return sum;
  }
  async function cut(img, opt) {
    opt = opt || {}; var F = await weights(), W0 = img.naturalWidth || img.width, H0 = img.naturalHeight || img.height, k = Math.min(1, (opt.max || 1000) / Math.max(W0, H0)), W = Math.max(1, Math.round(W0 * k)), H = Math.max(1, Math.round(H0 * k));
    var cv = document.createElement("canvas"); cv.width = W; cv.height = H; var g = cv.getContext("2d", { willReadFrequently: true }); g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.imageSmoothingQuality = "high"; g.drawImage(img, 0, 0, W, H);
    var full = { x: 0, y: 0, w: W, h: H }, M = await mask(cv, full, F), b = boxOf(M, .5);
    if (!b || b.n < .015) throw new Error("no person");
    // a second, closer look at the part with the person gives a finer edge
    var z = W / M.w, bx = { x: b.x * z, y: b.y * z, w: b.w * z, h: b.h * z }, pw = bx.w * .14, ph = bx.h * .1, x0 = Math.max(0, bx.x - pw), y0 = Math.max(0, bx.y - ph), cl = { x: x0, y: y0, w: Math.min(W, bx.x + bx.w + pw) - x0, h: Math.min(H, bx.y + bx.h + ph) - y0 };
    var M2 = cl.w * cl.h < W * H * .8 ? await mask(cv, cl, F) : null, b2 = M2 && boxOf(M2, .5); if (!b2 || b2.n < .1) M2 = null;
    var p = new Float32Array(W * H), x, y, i;
    for (y = 0, i = 0; y < H; y++) for (x = 0; x < W; x++, i++) {
      var v = at(M, (x + .5) * M.w / W - .5, (y + .5) * M.h / H - .5);
      if (M2) v = x >= cl.x && x < cl.x + cl.w && y >= cl.y && y < cl.y + cl.h ? .3 * v + .7 * at(M2, (x + .5 - cl.x) * M2.w / cl.w - .5, (y + .5 - cl.y) * M2.h / cl.h - .5) : 0;
      p[i] = v;
    }
    await pause(); biggest(p, W, H); var D = g.getImageData(0, 0, W, H), d = D.data, r = Math.max(2, Math.round(Math.max(cl.w, cl.h) / 90)), q = refine(p, d, W, H, r, 2e-4), n = 0;
    for (i = 0; i < q.length; i++) { var A = p[i] > .985 ? 1 : p[i] < .02 ? 0 : (q[i] - .42) / .4; A = A < 0 ? 0 : A > 1 ? 1 : A; A = A * A * (3 - 2 * A); d[i * 4 + 3] = Math.round(A * 255); if (A > .5) n++; }
    if (n < W * H * .035) throw new Error("no person");
    // the colour of the old background is taken out of the half-transparent edge
    var e = Math.max(2, r), al = new Float32Array(W * H), c3 = [0, 1, 2].map(function () { return new Float32Array(W * H); }); for (i = 0; i < al.length; i++) { al[i] = d[i * 4 + 3] > 245 ? 1 : 0; for (x = 0; x < 3; x++) c3[x][i] = al[i] * d[i * 4 + x]; }
    var ab = blur(al, W, H, e); c3 = c3.map(function (c) { return blur(c, W, H, e); }); for (i = 0; i < al.length; i++) { var a8 = d[i * 4 + 3]; if (a8 && a8 <= 245 && ab[i] > .02) for (x = 0; x < 3; x++) { var t = a8 / 255; d[i * 4 + x] = d[i * 4 + x] * t + c3[x][i] / ab[i] * (1 - t); } }
    g.putImageData(D, 0, 0); return { canvas: cv, share: n / (W * H) };
  }
  function crop(cv) {
    var W = cv.width, H = cv.height, d = cv.getContext("2d").getImageData(0, 0, W, H).data, x0 = W, y0 = H, x1 = 0, y1 = 0;
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 60) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    var c = document.createElement("canvas"); c.width = x1 - x0 + 1; c.height = y1 - y0 + 1; c.getContext("2d").drawImage(cv, -x0, -y0); return c;
  }
  window.VPCUT = { cut: cut, crop: crop, warm: weights, run: run, png: function (img, opt) { return cut(img, opt).then(function (r) { return crop(r.canvas).toDataURL("image/png"); }); } };
})();
