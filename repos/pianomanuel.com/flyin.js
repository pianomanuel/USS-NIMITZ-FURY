
      /* ================= THE 3D BRIDGE — FLY-IN (ported from the dev server) =================
         The full-minute fly-in and the Deck 1 bridge scene it flies through,
         ported from the dev server's client-side three.js build (v16) into
         this static page. Everything renders on this device from geometry —
         no models, textures, or data are fetched. three.js r160 rides along
         as a classic script (three.js, global THREE); the orbit
         controls and rounded boxes the dev build took from three's addons
         are implemented here in miniature, with the same behavior. */
      (function () {
        "use strict";
        var mountEl = document.getElementById("bridge3dMount");
        var statusEl = document.getElementById("bridge3dStatus");
        var viewsEl = document.getElementById("bridge3dViews");
        if (!mountEl || !statusEl || !viewsEl) return;

        /* ---------------- shared helpers ---------------- */
        var GOLD = 0xd4af37;
        var GOLD_SOFT = 0xe8cf7a;
        var HULL = 0x17181c;
        var HULL_DARK = 0x0c0c0e;

        function setSRGB(tex) {
          if ("colorSpace" in tex && THREE.SRGBColorSpace !== undefined) tex.colorSpace = THREE.SRGBColorSpace;
          else if (THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
          return tex;
        }
        function mat(color, roughness, metalness) {
          var m = new THREE.MeshStandardMaterial({
            color: color,
            roughness: roughness === undefined ? 0.6 : roughness,
            metalness: metalness === undefined ? 0.2 : metalness
          });
          m.envMapIntensity = 0.35;
          return m;
        }
        function emissiveMat(color, intensity) {
          var m = new THREE.MeshStandardMaterial({
            color: 0x111111,
            emissive: color,
            emissiveIntensity: intensity === undefined ? 1.6 : intensity,
            roughness: 0.4,
            metalness: 0
          });
          m.envMapIntensity = 0.35;
          return m;
        }
        /* RoundedBoxGeometry stand-in (a three addon in the dev build). */
        function rbox(w, h, d) { return new THREE.BoxGeometry(w, h, d); }

        function softDotTexture() {
          var c = document.createElement("canvas");
          c.width = c.height = 64;
          var g = c.getContext("2d");
          if (g) {
            var grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
            grad.addColorStop(0, "rgba(255,255,255,1)");
            grad.addColorStop(0.4, "rgba(255,255,255,0.6)");
            grad.addColorStop(1, "rgba(255,255,255,0)");
            g.fillStyle = grad;
            g.fillRect(0, 0, 64, 64);
          }
          return setSRGB(new THREE.CanvasTexture(c));
        }
        function starfield(count, radius, size) {
          size = size === undefined ? 1.6 : size;
          var geo = new THREE.BufferGeometry();
          var pos = new Float32Array(count * 3);
          for (var i = 0; i < count; i++) {
            var v = new THREE.Vector3().randomDirection().multiplyScalar(radius * (0.6 + Math.random() * 0.4));
            pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z;
          }
          geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
          var m = new THREE.PointsMaterial({
            size: size, map: softDotTexture(), transparent: true, depthWrite: false,
            color: 0xf5efdd, sizeAttenuation: true
          });
          return new THREE.Points(geo, m);
        }
        function labelSprite(text, scale, color) {
          scale = scale === undefined ? 1 : scale;
          color = color === undefined ? "#e8cf7a" : color;
          var c = document.createElement("canvas");
          var g = c.getContext("2d");
          var font = "600 44px 'Helvetica Neue', Arial, sans-serif";
          if (g) g.font = font;
          var w = Math.max(64, Math.ceil((g ? g.measureText(text).width : text.length * 26)) + 36);
          c.width = w; c.height = 72;
          if (g) {
            g.font = font; g.textAlign = "center"; g.textBaseline = "middle";
            g.shadowColor = "rgba(0,0,0,0.9)"; g.shadowBlur = 10;
            g.fillStyle = color;
            g.fillText(text, w / 2, 38);
          }
          var tex = setSRGB(new THREE.CanvasTexture(c));
          var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
          s.scale.set((w / 72) * 0.34 * scale, 0.34 * scale, 1);
          return s;
        }
        /* A console screen: gold readouts drawn on canvas — bars, traces, grids. */
        function screenTexture(seed, tint) {
          tint = tint === undefined ? "#d4af37" : tint;
          var c = document.createElement("canvas");
          c.width = 256; c.height = 160;
          var g = c.getContext("2d");
          if (g) {
            g.fillStyle = "#07090c";
            g.fillRect(0, 0, 256, 160);
            var s = seed * 7919 + 13;
            var rnd = function () { s = (s * 16807) % 2147483647; return s / 2147483647; };
            g.strokeStyle = "rgba(212,175,55,0.25)";
            for (var x = 0; x <= 256; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 160); g.stroke(); }
            for (var y = 0; y <= 160; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
            for (var i = 0; i < 7; i++) {
              var yy = 14 + i * 20;
              var wdt = 40 + rnd() * 170;
              g.fillStyle = i % 3 === 0 ? "#7fb7c9" : tint;
              g.globalAlpha = 0.55 + rnd() * 0.45;
              g.fillRect(12, yy, wdt, 8);
            }
            g.globalAlpha = 1;
            g.strokeStyle = tint; g.lineWidth = 2;
            g.beginPath();
            for (var x2 = 0; x2 <= 240; x2 += 16) {
              var y2 = 128 + Math.sin(x2 * 0.05 + seed) * 12 * (0.5 + rnd() * 0.5);
              if (x2 === 0) g.moveTo(8 + x2, y2); else g.lineTo(8 + x2, y2);
            }
            g.stroke();
          }
          return setSRGB(new THREE.CanvasTexture(c));
        }
        function screenPanel(w, h, seed, tint) {
          var tex = screenTexture(seed, tint);
          var m = new THREE.Mesh(
            new THREE.PlaneGeometry(w, h),
            new THREE.MeshStandardMaterial({
              map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.55,
              roughness: 0.35, metalness: 0.1
            })
          );
          m.material.envMapIntensity = 0.35;
          return m;
        }
        /* A stylized officer figure. Seated figures sit on the command chairs;
           standing figures keep a watch. */
        function makeFigure(o) {
          var g = new THREE.Group();
          var uniform = mat(o.uniform, 0.75, 0.05);
          var trim = mat(o.trim, 0.35, 0.8);
          var skin = mat(o.skin, 0.65, 0);
          var hairM = mat(o.hair, 0.85, 0);
          var torsoH = o.seated ? 0.62 : 0.78;
          var hipY = o.seated ? 0.52 : 0.86;
          var torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, torsoH - 0.3, 6, 14), uniform);
          torso.position.y = hipY + torsoH / 2 - 0.05;
          torso.castShadow = true;
          g.add(torso);
          var chest = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.02), trim);
          chest.position.set(0, hipY + torsoH - 0.12, -0.2);
          g.add(chest);
          if (o.sash) {
            var sash = new THREE.Mesh(new THREE.BoxGeometry(0.13, torsoH + 0.22, 0.02), trim);
            sash.position.set(0.02, hipY + torsoH / 2 - 0.04, -0.21);
            sash.rotation.z = 0.62;
            g.add(sash);
            var braid = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.022, 8, 24), trim);
            braid.position.set(0, hipY + torsoH - 0.05, 0);
            braid.rotation.x = Math.PI / 2.4;
            g.add(braid);
          }
          var head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 24, 18), skin);
          head.position.y = hipY + torsoH + 0.14;
          head.castShadow = true;
          g.add(head);
          var hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.163, 24, 18), hairM);
          hairTop.position.set(0, head.position.y + 0.035, 0.028);
          hairTop.scale.set(1, 0.92, 1);
          g.add(hairTop);
          if (o.longHair) {
            var back = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.52, 0.09), hairM);
            back.position.set(0, head.position.y - 0.18, 0.13);
            back.rotation.x = 0.08;
            g.add(back);
            var side = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.4, 0.2), hairM);
            side.position.set(-0.17, head.position.y - 0.14, 0.02);
            g.add(side);
            var side2 = side.clone();
            side2.position.x = 0.17;
            g.add(side2);
          }
          var armGeo = new THREE.CapsuleGeometry(0.055, 0.42, 4, 10);
          [-1, 1].forEach(function (sx) {
            var arm = new THREE.Mesh(armGeo, uniform);
            arm.position.set(sx * 0.29, hipY + torsoH - 0.22, 0);
            arm.rotation.z = sx * 0.16;
            if (o.seated) { arm.rotation.x = -0.5; arm.position.z = -0.06; }
            g.add(arm);
          });
          if (o.seated) {
            [-1, 1].forEach(function (sx) {
              var thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.3, 4, 10), uniform);
              thigh.position.set(sx * 0.11, hipY - 0.02, -0.2);
              thigh.rotation.x = Math.PI / 2 - 0.12;
              g.add(thigh);
              var shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.3, 4, 10), uniform);
              shin.position.set(sx * 0.11, 0.22, -0.38);
              g.add(shin);
            });
          } else {
            var legGeo = new THREE.CapsuleGeometry(0.075, 0.62, 4, 10);
            [-1, 1].forEach(function (sx) {
              var leg = new THREE.Mesh(legGeo, uniform);
              leg.position.set(sx * 0.11, 0.45, 0);
              g.add(leg);
            });
          }
          return g;
        }
        function makeChair(trimColor) {
          trimColor = trimColor === undefined ? GOLD : trimColor;
          var g = new THREE.Group();
          var leather = mat(0x14100a, 0.85, 0);
          var frame = mat(0x23211c, 0.4, 0.7);
          var trim = mat(trimColor, 0.3, 0.9);
          var pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, 0.42, 16), frame);
          pedestal.position.y = 0.21;
          g.add(pedestal);
          var seat = new THREE.Mesh(rbox(0.62, 0.13, 0.58), leather);
          seat.position.y = 0.48;
          seat.castShadow = true;
          g.add(seat);
          var back = new THREE.Mesh(rbox(0.62, 0.85, 0.13), leather);
          back.position.set(0, 0.95, 0.27);
          back.rotation.x = 0.1;
          back.castShadow = true;
          g.add(back);
          var backTrim = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.045, 0.02), trim);
          backTrim.position.set(0, 1.34, 0.225);
          backTrim.rotation.x = 0.1;
          g.add(backTrim);
          [-1, 1].forEach(function (sx) {
            var arm = new THREE.Mesh(rbox(0.09, 0.06, 0.44), frame);
            arm.position.set(sx * 0.36, 0.72, 0);
            g.add(arm);
            var post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.05), frame);
            post.position.set(sx * 0.36, 0.6, 0.16);
            g.add(post);
          });
          return g;
        }
        function makeConsole(w, seed, tint) {
          var g = new THREE.Group();
          var body = new THREE.Mesh(rbox(w, 0.95, 0.62), mat(0x191712, 0.45, 0.5));
          body.position.y = 0.48;
          body.castShadow = true;
          g.add(body);
          var desk = screenPanel(w * 0.88, 0.34, seed, tint);
          desk.position.set(0, 0.99, -0.08);
          desk.rotation.x = -Math.PI / 2 + 0.5;
          g.add(desk);
          var up = screenPanel(w * 0.8, 0.5, seed + 40, tint);
          up.position.set(0, 1.32, 0.22);
          up.rotation.x = 0.28;
          g.add(up);
          var strip = new THREE.Mesh(new THREE.BoxGeometry(w, 0.03, 0.02), emissiveMat(GOLD, 1.2));
          strip.position.set(0, 0.97, -0.32);
          g.add(strip);
          return g;
        }

        /* The ship herself, exterior: a successor's silhouette — broad saucer,
           a compact engineering hull, twin nacelles held high, black hull with
           gold trim and lit windows. */
        function buildShipExterior() {
          var ship = new THREE.Group();
          var hull = mat(HULL, 0.38, 0.85);
          var dark = mat(HULL_DARK, 0.5, 0.7);
          var gold = mat(GOLD, 0.28, 1);
          var pts = [];
          pts.push(new THREE.Vector2(0, 0));
          pts.push(new THREE.Vector2(9.5, 0));
          pts.push(new THREE.Vector2(13.6, 0.55));
          pts.push(new THREE.Vector2(15, 1.25));
          pts.push(new THREE.Vector2(14.6, 1.8));
          pts.push(new THREE.Vector2(11, 2.35));
          pts.push(new THREE.Vector2(4.5, 2.7));
          pts.push(new THREE.Vector2(0, 2.8));
          var saucer = new THREE.Mesh(new THREE.LatheGeometry(pts, 56), hull);
          saucer.castShadow = true;
          ship.add(saucer);
          var rim = new THREE.Mesh(new THREE.TorusGeometry(14.85, 0.14, 10, 72), gold);
          rim.rotation.x = Math.PI / 2;
          rim.position.y = 1.5;
          ship.add(rim);
          var dome = new THREE.Mesh(
            new THREE.SphereGeometry(2.5, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), dark);
          dome.position.y = 2.7;
          ship.add(dome);
          var domeTrim = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.09, 8, 40), gold);
          domeTrim.rotation.x = Math.PI / 2;
          domeTrim.position.y = 2.72;
          ship.add(domeTrim);
          var domeLight = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), emissiveMat(GOLD_SOFT, 2.4));
          domeLight.position.y = 5.25;
          ship.add(domeLight);
          var winMat = emissiveMat(0xffd98a, 1.5);
          var winGeo = new THREE.BoxGeometry(0.5, 0.16, 0.05);
          var windows = new THREE.InstancedMesh(winGeo, winMat, 90);
          var mtx = new THREE.Matrix4();
          var q = new THREE.Quaternion();
          var wi = 0;
          for (var ring = 0; ring < 2; ring++) {
            var r = ring === 0 ? 14.2 : 12.4;
            var y = ring === 0 ? 1.55 : 2.1;
            for (var i = 0; i < 45; i++) {
              var a = (i / 45) * Math.PI * 2 + ring * 0.07;
              var p = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
              q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), p.clone().setY(0).normalize());
              mtx.compose(p, q, new THREE.Vector3(1, 1, 1));
              windows.setMatrixAt(wi++, mtx);
            }
          }
          ship.add(windows);
          var engPts = [];
          engPts.push(new THREE.Vector2(0, -3.4));
          engPts.push(new THREE.Vector2(2.6, -3.1));
          engPts.push(new THREE.Vector2(3.6, -1.2));
          engPts.push(new THREE.Vector2(3.4, 1.4));
          engPts.push(new THREE.Vector2(2.2, 2.6));
          engPts.push(new THREE.Vector2(0, 2.8));
          var eng = new THREE.Mesh(new THREE.LatheGeometry(engPts, 36), hull);
          eng.position.set(0, -0.6, 13.5);
          eng.castShadow = true;
          ship.add(eng);
          var neck = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.4, 5.5), hull);
          neck.position.set(0, 0.6, 9.5);
          neck.rotation.x = 0.5;
          ship.add(neck);
          var deflector = new THREE.Mesh(new THREE.CircleGeometry(1.5, 28), emissiveMat(0x9fd4e8, 1.1));
          deflector.position.set(0, -1.4, 10.2);
          deflector.rotation.y = Math.PI;
          deflector.rotation.x = 0.15;
          ship.add(deflector);
          [-1, 1].forEach(function (sx) {
            var pylon = new THREE.Mesh(new THREE.BoxGeometry(0.5, 4.6, 1.6), hull);
            pylon.position.set(sx * 5.4, 2.2, 14.5);
            pylon.rotation.z = sx * -0.5;
            ship.add(pylon);
            var nac = new THREE.Group();
            var bodyPts = [];
            bodyPts.push(new THREE.Vector2(0, -5.5));
            bodyPts.push(new THREE.Vector2(0.85, -5));
            bodyPts.push(new THREE.Vector2(1.05, -2));
            bodyPts.push(new THREE.Vector2(1.05, 3.4));
            bodyPts.push(new THREE.Vector2(0.8, 5));
            bodyPts.push(new THREE.Vector2(0, 5.4));
            var body = new THREE.Mesh(new THREE.LatheGeometry(bodyPts, 24), hull);
            body.rotation.x = Math.PI / 2;
            nac.add(body);
            var glow = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 6.4, 4, 12), emissiveMat(0x86c5e8, 1.8));
            glow.rotation.x = Math.PI / 2;
            glow.position.set(0, 0.62, 0);
            nac.add(glow);
            var cap = new THREE.Mesh(new THREE.SphereGeometry(0.95, 18, 12), gold);
            cap.position.set(0, 0, -5.3);
            cap.scale.set(1, 1, 0.6);
            nac.add(cap);
            nac.position.set(sx * 7.6, 4.4, 14.5);
            ship.add(nac);
          });
          return ship;
        }

        /* ---------------- camera tween rig ---------------- */
        function CamRig(camera) {
          this.camera = camera;
          this.target = new THREE.Vector3();
          this.controls = null;
          this.tween = null;
        }
        CamRig.prototype.goTo = function (pos, tg, dur, onDone) {
          this.tween = {
            t: 0, dur: dur === undefined ? 1.7 : dur,
            fromPos: this.camera.position.clone(),
            toPos: new THREE.Vector3(pos[0], pos[1], pos[2]),
            fromTg: this.target.clone(),
            toTg: new THREE.Vector3(tg[0], tg[1], tg[2]),
            onDone: onDone
          };
          if (this.controls) this.controls.enabled = false;
        };
        CamRig.prototype.snap = function (pos, tg) {
          this.tween = null;
          this.camera.position.set(pos[0], pos[1], pos[2]);
          this.target.set(tg[0], tg[1], tg[2]);
          this.camera.lookAt(this.target);
          if (this.controls) {
            this.controls.target.copy(this.target);
            this.controls.enabled = true;
          }
        };
        Object.defineProperty(CamRig.prototype, "busy", {
          get: function () { return this.tween !== null; }
        });
        CamRig.prototype.update = function (dt) {
          if (!this.tween) {
            if (this.controls) this.target.copy(this.controls.target);
            return;
          }
          var tw = this.tween;
          tw.t += dt;
          var k = Math.min(1, tw.t / tw.dur);
          var e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          this.camera.position.lerpVectors(tw.fromPos, tw.toPos, e);
          this.target.lerpVectors(tw.fromTg, tw.toTg, e);
          this.camera.lookAt(this.target);
          if (k >= 1) {
            this.tween = null;
            if (this.controls) {
              this.controls.target.copy(this.target);
              this.controls.enabled = true;
            }
            if (tw.onDone) tw.onDone();
          }
        };

        /* Orbit controls in miniature — drag to look, wheel or pinch to move
           closer, with the same damping feel as the dev build's OrbitControls.
           The camera rig owns the camera during tweens and flights; this only
           steers when the page hands it over. */
        function MiniOrbitControls(camera, dom) {
          this.camera = camera;
          this.domElement = dom;
          this.target = new THREE.Vector3();
          this.enabled = true;
          this.enableDamping = true;
          this.dampingFactor = 0.08;
          this.minDistance = 1.1;
          this.maxDistance = 300;
          this._dTheta = 0;
          this._dPhi = 0;
          this._scale = 1;
          this._pointers = [];
          this._lastX = 0;
          this._lastY = 0;
          this._lastPinch = 0;
          var self = this;
          this._onPointerDown = function (ev) {
            if (!self.enabled) return;
            self._pointers.push({ id: ev.pointerId, x: ev.clientX, y: ev.clientY });
            if (self._pointers.length === 1) {
              self._lastX = ev.clientX; self._lastY = ev.clientY;
            } else if (self._pointers.length === 2) {
              self._lastPinch = self._pinchDist();
            }
            if (dom.setPointerCapture) { try { dom.setPointerCapture(ev.pointerId); } catch (err) { /* capture is a nicety */ } }
          };
          this._onPointerMove = function (ev) {
            if (!self.enabled) return;
            var idx = -1;
            for (var i = 0; i < self._pointers.length; i++) if (self._pointers[i].id === ev.pointerId) idx = i;
            if (idx < 0) return;
            self._pointers[idx].x = ev.clientX;
            self._pointers[idx].y = ev.clientY;
            if (self._pointers.length === 1) {
              var dx = ev.clientX - self._lastX;
              var dy = ev.clientY - self._lastY;
              self._lastX = ev.clientX; self._lastY = ev.clientY;
              var h = dom.clientHeight || 480;
              self._dTheta -= (2 * Math.PI * dx / h);
              self._dPhi -= (2 * Math.PI * dy / h);
            } else if (self._pointers.length === 2) {
              var d = self._pinchDist();
              if (self._lastPinch > 0 && d > 0) self._scale *= self._lastPinch / d;
              self._lastPinch = d;
            }
          };
          this._onPointerUp = function (ev) {
            self._pointers = self._pointers.filter(function (p) { return p.id !== ev.pointerId; });
            if (self._pointers.length === 1) {
              self._lastX = self._pointers[0].x; self._lastY = self._pointers[0].y;
            }
            self._lastPinch = 0;
          };
          this._onWheel = function (ev) {
            if (!self.enabled) return;
            ev.preventDefault();
            self._scale *= ev.deltaY < 0 ? 0.92 : 1 / 0.92;
          };
          dom.addEventListener("pointerdown", this._onPointerDown);
          dom.addEventListener("pointermove", this._onPointerMove);
          dom.addEventListener("pointerup", this._onPointerUp);
          dom.addEventListener("pointercancel", this._onPointerUp);
          dom.addEventListener("wheel", this._onWheel, { passive: false });
        }
        MiniOrbitControls.prototype._pinchDist = function () {
          if (this._pointers.length < 2) return 0;
          var a = this._pointers[0], b = this._pointers[1];
          return Math.hypot(a.x - b.x, a.y - b.y);
        };
        MiniOrbitControls.prototype.update = function () {
          var offset = this.camera.position.clone().sub(this.target);
          var sph = new THREE.Spherical().setFromVector3(offset);
          sph.theta += this._dTheta;
          sph.phi += this._dPhi;
          sph.phi = Math.max(0.05, Math.min(Math.PI - 0.05, sph.phi));
          sph.radius = Math.max(this.minDistance, Math.min(this.maxDistance, sph.radius * this._scale));
          this.camera.position.copy(this.target).add(new THREE.Vector3().setFromSpherical(sph));
          this.camera.lookAt(this.target);
          if (this.enableDamping) {
            this._dTheta *= 1 - this.dampingFactor;
            this._dPhi *= 1 - this.dampingFactor;
          } else {
            this._dTheta = 0; this._dPhi = 0;
          }
          this._scale = 1;
        };
        MiniOrbitControls.prototype.dispose = function () {
          var dom = this.domElement;
          dom.removeEventListener("pointerdown", this._onPointerDown);
          dom.removeEventListener("pointermove", this._onPointerMove);
          dom.removeEventListener("pointerup", this._onPointerUp);
          dom.removeEventListener("pointercancel", this._onPointerUp);
          dom.removeEventListener("wheel", this._onWheel);
        };

        /* A small lit-room environment for reflections — the dev build's
           RoomEnvironment addon, rebuilt from plain geometry. */
        function environmentTexture(renderer) {
          var s = new THREE.Scene();
          var room = new THREE.Mesh(
            new THREE.BoxGeometry(20, 20, 20),
            new THREE.MeshBasicMaterial({ side: THREE.BackSide })
          );
          room.material.color.setRGB(0.05, 0.045, 0.06);
          s.add(room);
          function panel(w, h, x, y, z, rx, ry, r, g, b) {
            var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial());
            m.material.color.setRGB(r, g, b);
            m.position.set(x, y, z);
            m.rotation.set(rx, ry, 0);
            s.add(m);
          }
          panel(10, 4, 0, 8, -9.9, 0, 0, 5, 4.6, 3.4);
          panel(6, 3, -9.9, 4, 0, 0, Math.PI / 2, 1.2, 1.4, 1.8);
          panel(6, 3, 9.9, 4, 0, 0, -Math.PI / 2, 1.6, 1.3, 0.7);
          panel(8, 3, 0, 3, 9.9, 0, Math.PI, 0.9, 0.8, 0.6);
          var pmrem = new THREE.PMREMGenerator(renderer);
          var tex = pmrem.fromScene(s, 0.04).texture;
          pmrem.dispose();
          return tex;
        }
        function baseScene(renderer) {
          var scene = new THREE.Scene();
          scene.background = new THREE.Color(0x030304);
          scene.environment = environmentTexture(renderer);
          return scene;
        }
        function disposeScene(scene) {
          scene.traverse(function (obj) {
            if (obj.geometry) obj.geometry.dispose();
            var m = obj.material;
            if (Array.isArray(m)) m.forEach(function (x) { x.dispose(); });
            else if (m) m.dispose();
          });
        }

        /* ================= THE 3D BRIDGE ================= */
        function buildBridgeScene(renderer, opts) {
          var camera = new THREE.PerspectiveCamera(55, 1, 0.1, 600);
          var scene = baseScene(renderer);
          var rig = new CamRig(camera);

          /* --- exterior leg of the fly-in --- */
          var spaceGroup = new THREE.Group();
          spaceGroup.add(starfield(1400, 320, 2.2));
          var ship = buildShipExterior();
          ship.position.set(0, 0, 0);
          spaceGroup.add(ship);
          var spaceKey = new THREE.DirectionalLight(0xfff2d8, 2.6);
          spaceKey.position.set(30, 26, 18);
          spaceGroup.add(spaceKey);
          spaceGroup.add(new THREE.HemisphereLight(0x8fa3c7, 0x0a0a12, 0.5));
          scene.add(spaceGroup);

          /* --- the bridge interior --- */
          var bridge = new THREE.Group();
          var W = 17, D = 13, H = 4.4;
          var wallM = mat(0x12100c, 0.7, 0.3);
          var floorM = mat(0x0a0a0c, 0.35, 0.4);
          var floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.12, D), floorM);
          floor.position.y = -0.06;
          floor.receiveShadow = true;
          bridge.add(floor);
          var dais = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 0.14, 40), mat(0x16130c, 0.4, 0.5));
          dais.position.set(0, 0.07, 1.1);
          dais.scale.z = 0.78;
          dais.receiveShadow = true;
          bridge.add(dais);
          var daisTrim = new THREE.Mesh(new THREE.TorusGeometry(3.5, 0.035, 8, 48), mat(GOLD, 0.3, 0.9));
          daisTrim.rotation.x = Math.PI / 2;
          daisTrim.position.set(0, 0.145, 1.1);
          daisTrim.scale.set(1, 0.78, 1);
          bridge.add(daisTrim);
          var ceil = new THREE.Mesh(new THREE.BoxGeometry(W, 0.12, D), wallM);
          ceil.position.y = H;
          bridge.add(ceil);
          [-1, 1].forEach(function (sx) {
            var strip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, D - 2), emissiveMat(GOLD_SOFT, 1.1));
            strip.position.set(sx * 5.4, H - 0.08, 0);
            bridge.add(strip);
          });
          var domeLightMesh = new THREE.Mesh(
            new THREE.CylinderGeometry(1.5, 1.7, 0.16, 28), emissiveMat(0xffe9b0, 1.5));
          domeLightMesh.position.set(0, H - 0.1, 0.6);
          bridge.add(domeLightMesh);
          var backWall = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.15), wallM);
          backWall.position.set(0, H / 2, D / 2);
          bridge.add(backWall);
          [-1, 1].forEach(function (sx) {
            var side = new THREE.Mesh(new THREE.BoxGeometry(0.15, H, D), wallM);
            side.position.set(sx * W / 2, H / 2, 0);
            bridge.add(side);
            var strip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.07, D - 1.5), emissiveMat(GOLD, 1.3));
            strip.position.set(sx * (W / 2 - 0.1), 2.9, 0);
            bridge.add(strip);
          });
          var frontWall = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.15), wallM);
          frontWall.position.set(0, H / 2, -D / 2);
          bridge.add(frontWall);
          var screenGroup = new THREE.Group();
          var screenFrame = new THREE.Mesh(new THREE.BoxGeometry(12.1, 3.5, 0.08), mat(GOLD, 0.3, 0.9));
          screenFrame.position.set(0, 2.25, -D / 2 + 0.14);
          screenGroup.add(screenFrame);
          var screenBg = new THREE.Mesh(
            new THREE.PlaneGeometry(11.6, 3.1), new THREE.MeshBasicMaterial({ color: 0x020208 }));
          screenBg.position.set(0, 2.25, -D / 2 + 0.2);
          screenGroup.add(screenBg);
          var screenStars = starfield(500, 30, 0.4);
          screenStars.position.set(0, 2.25, -D / 2 + 0.45);
          screenStars.scale.set(0.19, 0.05, 0.02);
          screenGroup.add(screenStars);
          bridge.add(screenGroup);
          var screenLabel = labelSprite("MAIN VIEWSCREEN", 0.8);
          screenLabel.position.set(0, 4.25, -D / 2 + 0.4);
          bridge.add(screenLabel);
          var conn = makeConsole(2.6, 3);
          conn.position.set(-3.4, 0, -3.4);
          conn.rotation.y = 0.16;
          bridge.add(conn);
          var connLabel = labelSprite("CONN", 0.75);
          connLabel.position.set(-3.4, 2.2, -3.4);
          bridge.add(connLabel);
          var ops = makeConsole(2.6, 7);
          ops.position.set(3.4, 0, -3.4);
          ops.rotation.y = -0.16;
          bridge.add(ops);
          var opsLabel = labelSprite("OPS", 0.75);
          opsLabel.position.set(3.4, 2.2, -3.4);
          bridge.add(opsLabel);
          var capChair = makeChair();
          capChair.position.set(-0.85, 0.14, 1.3);
          capChair.rotation.y = Math.PI;
          bridge.add(capChair);
          var eveChair = makeChair();
          eveChair.position.set(0.85, 0.14, 1.3);
          eveChair.rotation.y = Math.PI;
          bridge.add(eveChair);
          var captain = makeFigure({
            uniform: 0x101014, trim: GOLD, skin: 0xd9a37e, hair: 0x8a8a8f, longHair: false, seated: true
          });
          captain.position.set(-0.85, 0.62, 1.32);
          captain.rotation.y = Math.PI;
          bridge.add(captain);
          var capLabel = labelSprite("CAPTAIN ROBERT", 0.85);
          capLabel.position.set(-0.85, 2.35, 1.3);
          bridge.add(capLabel);
          var eve = makeFigure({
            uniform: 0x1b2340, trim: GOLD, skin: 0xe8b48f, hair: 0x2a1a12, longHair: true, seated: true
          });
          eve.position.set(0.85, 0.62, 1.32);
          eve.rotation.y = Math.PI;
          bridge.add(eve);
          var eveLabel = labelSprite("EVE · FIRST OFFICER", 0.85);
          eveLabel.position.set(0.85, 2.35, 1.3);
          bridge.add(eveLabel);
          /* The tactical rail curving behind the command chairs — and the third
             person on the bridge, standing her watch at it. */
          var railMat = mat(0x191712, 0.45, 0.5);
          railMat.side = THREE.DoubleSide;
          var rail = new THREE.Mesh(
            new THREE.CylinderGeometry(4.2, 4.2, 1.06, 40, 1, true, -Math.PI * 0.32, Math.PI * 0.64), railMat);
          rail.position.set(0, 0.53, 1.1);
          bridge.add(rail);
          var railTrimMat = emissiveMat(GOLD, 1.1);
          for (var ri = 0; ri <= 12; ri++) {
            var th = -Math.PI * 0.32 + (ri / 12) * Math.PI * 0.64;
            var seg = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.035, 0.05), railTrimMat);
            seg.position.set(Math.sin(th) * 4.2, 1.07, 1.1 + Math.cos(th) * 4.2);
            seg.rotation.y = th;
            bridge.add(seg);
          }
          var railScreen = screenPanel(2.6, 0.55, 21);
          railScreen.position.set(0, 1.48, 5.12);
          railScreen.rotation.y = Math.PI;
          railScreen.rotation.x = 0.15;
          bridge.add(railScreen);
          var tacLabel = labelSprite("TACTICAL", 0.75);
          tacLabel.position.set(0, 2.3, 5.1);
          bridge.add(tacLabel);
          var animatron = makeFigure({
            uniform: 0x0b0b0e, trim: GOLD, skin: 0xe8b48f, hair: 0x2a1a12, longHair: true, sash: true, seated: false
          });
          animatron.position.set(0, 0, 4.35);
          animatron.rotation.y = Math.PI;
          bridge.add(animatron);
          var anaLabel = labelSprite("THE ANIMATRON · THIRD OFFICER", 0.9, "#f0d98c");
          anaLabel.position.set(0, 2.15, 4.35);
          bridge.add(anaLabel);
          var aftStations = [
            ["SCIENCE", -6.1, 11],
            ["MISSION OPS", -2.1, 15],
            ["ENVIRONMENT", 2.1, 19],
            ["ENGINEERING", 6.1, 23]
          ];
          aftStations.forEach(function (st3) {
            var st = makeConsole(2.7, st3[2]);
            st.position.set(st3[1], 0, D / 2 - 0.85);
            st.rotation.y = Math.PI;
            bridge.add(st);
            var lb = labelSprite(st3[0], 0.7);
            lb.position.set(st3[1], 2.25, D / 2 - 0.85);
            bridge.add(lb);
          });
          [-1, 1].forEach(function (sx) {
            var door = new THREE.Mesh(rbox(1.3, 2.9, 0.1), mat(0x1d1a13, 0.4, 0.6));
            door.position.set(sx * (W / 2 - 0.12), 1.45, D / 2 - 1.9);
            door.rotation.y = sx * Math.PI / 2;
            bridge.add(door);
            var doorTrim = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.9, 0.06), emissiveMat(GOLD, 1));
            doorTrim.position.set(sx * (W / 2 - 0.2), 1.45, D / 2 - 1.9);
            bridge.add(doorTrim);
            var dl = labelSprite(sx < 0 ? "READY ROOM" : "OBSERVATION LOUNGE", 0.62);
            dl.position.set(sx * (W / 2 - 0.7), 3.25, D / 2 - 1.9);
            bridge.add(dl);
          });
          var key = new THREE.PointLight(0xffdf9e, 60, 30, 1.7);
          key.position.set(0, H - 0.5, 0.6);
          key.castShadow = true;
          key.shadow.mapSize.set(1024, 1024);
          bridge.add(key);
          var fill = new THREE.PointLight(0x7fa8c9, 22, 26, 1.8);
          fill.position.set(0, 2.4, -D / 2 + 2);
          bridge.add(fill);
          bridge.add(new THREE.HemisphereLight(0xffe9bb, 0x0b0906, 0.35));
          bridge.visible = false;
          scene.add(bridge);

          /* --- fly-in choreography ---
             A full minute, the way the Captain asked for it. Three legs:
               1. Exterior (40s): a long approach out of the stars, then a slow
                  sweep around the ship — stern, port beam, bow — rising over
                  the saucer to the bridge dome.
               2. Crossing (5s): the camera sinks to the dome light and the view
                  fades through the dome into Deck 1 under a black fade carried
                  on the camera itself.
               3. Interior (24s): a glide across the bridge — in over the aft
                  stations, past the animatron at the tactical rail, by the
                  command chairs, forward between conn and ops to the
                  viewscreen — then a settle back into the Overview.
             Status lines narrate each leg through opts.onPhase. Reduced motion
             skips the whole flight and lands on the Overview at once. */
          var views = {
            Overview: { pos: [2.8, 3.6, 5.8], target: [0, 1.1, -1.8] },
            "Command chairs": { pos: [3.1, 2, 5.2], target: [0, 1.15, 1.2] },
            "The Animatron": { pos: [1.7, 1.8, 1.9], target: [0, 1.35, 4.4] },
            Viewscreen: { pos: [0, 1.7, 2.8], target: [0, 2.1, -6.5] },
            "Aft stations": { pos: [0, 2.4, -1.6], target: [0, 1.2, 6.5] }
          };
          scene.add(camera);
          var fadeMat = new THREE.MeshBasicMaterial({
            color: 0x000000, transparent: true, opacity: 0, depthTest: false, depthWrite: false
          });
          var fadePlane = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), fadeMat);
          fadePlane.position.z = -1;
          fadePlane.renderOrder = 999;
          camera.add(fadePlane);

          var EXT_DUR = 40, CROSS_DUR = 5, INT_DUR = 24;
          var extCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(95, 40, 150),
            new THREE.Vector3(80, 32, 112),
            new THREE.Vector3(50, 20, 70),
            new THREE.Vector3(30, 12, 42),
            new THREE.Vector3(14, 8, 26),
            new THREE.Vector3(-8, 6.5, 24),
            new THREE.Vector3(-20, 7, 6),
            new THREE.Vector3(-16, 8, -14),
            new THREE.Vector3(-6, 9, -12),
            new THREE.Vector3(0, 8.5, -5),
            new THREE.Vector3(0, 6.6, -1.2)
          ]);
          var extLook = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 2, 6),
            new THREE.Vector3(0, 2.5, 4),
            new THREE.Vector3(0, 3, 2),
            new THREE.Vector3(0, 3.5, 1),
            new THREE.Vector3(0, 4.2, 0.5),
            new THREE.Vector3(0, 5, 0),
            new THREE.Vector3(0, 5.1, 0)
          ]);
          var intCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 3.7, 5.5),
            new THREE.Vector3(1.6, 3.0, 5.2),
            new THREE.Vector3(2.9, 2.3, 3.6),
            new THREE.Vector3(1.4, 2.0, 1.6),
            new THREE.Vector3(-0.6, 1.9, -0.4),
            new THREE.Vector3(0, 2.1, -2.2),
            new THREE.Vector3(0, 2.7, 3.4)
          ]);
          var intLook = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 1.2, -1),
            new THREE.Vector3(0.2, 1.4, 2.5),
            new THREE.Vector3(0, 1.45, 4.3),
            new THREE.Vector3(-0.2, 1.35, 1.3),
            new THREE.Vector3(0.2, 1.6, -3.4),
            new THREE.Vector3(0, 2.2, -6.4),
            new THREE.Vector3(0, 1.5, -2.5)
          ]);
          var easeInOut = function (k) { return k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; };
          var stage = "exterior";
          var stageT = 0;
          var crossed = false;
          var msgIdx = -1;
          var EXT_MSGS = [
            [0.3, "The USS-NIMITZ-FURY — saucer, engineering hull, and warp nacelles"],
            [0.62, "Sweeping around her bow — up over the saucer"],
            [0.85, "Closing on the bridge dome — Deck 1"]
          ];
          var INT_MSGS = [
            [0.3, "The animatron at her watch — the tactical rail"],
            [0.55, "The command chairs — the Captain and Eve"],
            [0.8, "Conn and ops, facing the main viewscreen"]
          ];
          function fireMsgs(msgs, k) {
            for (var i = msgIdx + 1; i < msgs.length; i++) {
              var m = msgs[i];
              if (m && k >= m[0]) { msgIdx = i; if (opts.onPhase) opts.onPhase(m[1]); }
            }
          }
          function startFlyIn() {
            stage = "exterior";
            stageT = 0;
            crossed = false;
            msgIdx = -1;
            fadeMat.opacity = 0;
            spaceGroup.visible = true;
            bridge.visible = false;
            var start = extCurve.getPoint(0);
            var look = extLook.getPoint(0);
            rig.snap([start.x, start.y, start.z], [look.x, look.y, look.z]);
            if (rig.controls) rig.controls.enabled = false;
            if (opts.onPhase) opts.onPhase("Flying in — approaching the USS-NIMITZ-FURY");
          }
          function arrive() {
            stage = "bridge";
            fadeMat.opacity = 0;
            spaceGroup.visible = false;
            bridge.visible = true;
            var ov = views.Overview;
            if (!ov || opts.reducedMotion) {
              if (opts.onPhase) opts.onPhase("On the bridge — Deck 1");
              if (ov) rig.goTo(ov.pos, ov.target, 0.1);
              return;
            }
            /* The arrival line is held until the settle tween lands: the moment
               it fires, the page hands the camera to the orbit controls. */
            if (opts.onPhase) opts.onPhase("Settling in — taking the Overview");
            rig.goTo(ov.pos, ov.target, 2.2, function () {
              if (opts.onPhase) opts.onPhase("On the bridge — Deck 1");
            });
          }
          if (opts.reducedMotion) {
            stage = "bridge";
            spaceGroup.visible = false;
            bridge.visible = true;
            var ovr = views.Overview;
            if (ovr) rig.snap(ovr.pos, ovr.target);
          } else {
            startFlyIn();
          }
          var elapsed = 0;
          return {
            scene: scene,
            camera: camera,
            views: views,
            rig: rig,
            flyIn: opts.reducedMotion ? null : startFlyIn,
            bindControls: function (controls) {
              rig.controls = controls;
              controls.target.copy(rig.target);
            },
            goToView: function (name) {
              var v = views[name];
              if (v && stage === "bridge") rig.goTo(v.pos, v.target);
            },
            update: function (dt) {
              elapsed += dt;
              ship.rotation.y = Math.sin(elapsed * 0.05) * 0.04;
              eve.rotation.y = Math.PI + Math.sin(elapsed * 0.4) * 0.05;
              if (stage === "exterior") {
                stageT += dt;
                var k = Math.min(1, stageT / EXT_DUR);
                var e = easeInOut(k);
                camera.position.copy(extCurve.getPoint(e));
                rig.target.copy(extLook.getPoint(e));
                camera.lookAt(rig.target);
                fireMsgs(EXT_MSGS, k);
                if (k >= 1) {
                  stage = "crossing";
                  stageT = 0;
                  crossed = false;
                  msgIdx = -1;
                  if (opts.onPhase) opts.onPhase("Coming through the bridge dome — Deck 1");
                }
                return;
              }
              if (stage === "crossing") {
                stageT += dt;
                var k2 = Math.min(1, stageT / CROSS_DUR);
                fadeMat.opacity = k2 < 0.5 ? k2 * 2 : (1 - k2) * 2;
                if (k2 >= 0.5 && !crossed) {
                  crossed = true;
                  spaceGroup.visible = false;
                  bridge.visible = true;
                  var start2 = intCurve.getPoint(0);
                  var look2 = intLook.getPoint(0);
                  camera.position.copy(start2);
                  rig.target.copy(look2);
                  camera.lookAt(rig.target);
                }
                if (k2 >= 1) {
                  fadeMat.opacity = 0;
                  stage = "interior";
                  stageT = 0;
                  if (opts.onPhase) opts.onPhase("Inside — Deck 1, the bridge of the Fury");
                }
                return;
              }
              if (stage === "interior") {
                stageT += dt;
                var k3 = Math.min(1, stageT / INT_DUR);
                var e3 = easeInOut(k3);
                camera.position.copy(intCurve.getPoint(e3));
                rig.target.copy(intLook.getPoint(e3));
                camera.lookAt(rig.target);
                fireMsgs(INT_MSGS, k3);
                if (k3 >= 1) arrive();
                return;
              }
              rig.update(dt);
            },
            dispose: function () { disposeScene(scene); }
          };
        }

        /* ================= the viewport (the dev build's Scene3D, as plain script) =================
           Mounts the bridge scene into the framed viewport with named viewpoint
           buttons, a fly-in replay, and drag-to-look orbit controls. It starts
           the first time the Captain opens the Bridge — nothing on this page
           runs, or flies, before that. */
        var started = false;
        var flying = true;
        var handle = null;
        var activeView = "";
        var viewButtons = {};

        function setActiveView(name) {
          activeView = name;
          Object.keys(viewButtons).forEach(function (k) {
            var on = k === name;
            viewButtons[k].setAttribute("aria-pressed", on ? "true" : "false");
            viewButtons[k].classList.toggle("tile-3d-on", on);
            if (on) viewButtons[k].style.borderColor = "var(--gold)";
            else viewButtons[k].style.borderColor = "";
          });
        }
        function showError(msg) {
          var div = document.createElement("div");
          div.className = "bridge3d-error";
          var p = document.createElement("p");
          p.setAttribute("role", "alert");
          p.textContent = msg;
          div.appendChild(p);
          mountEl.appendChild(div);
        }
        function initBridge3D() {
          if (started) return;
          started = true;
          if (typeof THREE === "undefined") {
            showError("This device couldn't start the 3D view — the rest of the ship is unaffected. The bridge, the cabin, and the ship herself are all still here in words and pictures on the other pages.");
            return;
          }
          var renderer = null, controls = null, raf = 0;
          try {
            renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
            renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
            renderer.toneMapping = THREE.ACESFilmicToneMapping;
            renderer.toneMappingExposure = 1.06;
            renderer.shadowMap.enabled = true;
            renderer.shadowMap.type = THREE.PCFShadowMap;
            mountEl.appendChild(renderer.domElement);
            renderer.domElement.setAttribute("aria-hidden", "true");

            var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            handle = buildBridgeScene(renderer, {
              reducedMotion: reduced,
              onPhase: function (p) {
                statusEl.textContent = p;
                flying = p !== "On the bridge — Deck 1";
                if (p === "On the bridge — Deck 1") setActiveView("Overview");
              }
            });
            Object.keys(handle.views).forEach(function (name) {
              var b = document.createElement("button");
              b.type = "button";
              b.className = "tile-3d";
              b.textContent = name;
              b.setAttribute("aria-pressed", "false");
              b.addEventListener("click", function () {
                setActiveView(name);
                if (handle) handle.goToView(name);
              });
              viewsEl.appendChild(b);
              viewButtons[name] = b;
            });
            if (handle.flyIn) {
              var flyBtn = document.createElement("button");
              flyBtn.type = "button";
              flyBtn.className = "btn-3d-gold";
              flyBtn.textContent = "Fly in again";
              flyBtn.style.color = "#241a02";
              flyBtn.style.fontWeight = "700";
              flyBtn.addEventListener("click", function () {
                if (!handle || !handle.flyIn) return;
                flying = true;
                setActiveView("");
                handle.flyIn();
              });
              viewsEl.appendChild(flyBtn);
            }
            if (reduced) {
              setActiveView("Overview");
              statusEl.textContent = "On the bridge — Deck 1";
              flying = false;
            }

            controls = new MiniOrbitControls(handle.camera, renderer.domElement);
            controls.enableDamping = true;
            controls.dampingFactor = 0.08;
            controls.minDistance = 1.1;
            controls.maxDistance = 300;
            handle.bindControls(controls);

            var resize = function () {
              if (!renderer || !handle) return;
              var w = mountEl.clientWidth;
              var h = mountEl.clientHeight;
              if (w === 0 || h === 0) return;
              renderer.setSize(w, h, false);
              handle.camera.aspect = w / h;
              handle.camera.updateProjectionMatrix();
            };
            resize();
            if (typeof ResizeObserver !== "undefined") {
              var ro = new ResizeObserver(resize);
              ro.observe(mountEl);
            } else {
              window.addEventListener("resize", resize);
            }

            var clock = new THREE.Clock();
            var bridgePage = document.getElementById("page-bridge");
            var loop = function () {
              raf = requestAnimationFrame(loop);
              /* Off the Bridge page, the flight holds its place rather than
                 burning the battery on a view nobody is watching. */
              if (bridgePage && !bridgePage.classList.contains("active")) return;
              try {
                var dt = Math.min(clock.getDelta(), 0.05);
                if (handle) handle.update(dt, clock.elapsedTime);
                if (controls && handle && !flying && !handle.rig.busy) controls.update();
                if (renderer && handle) renderer.render(handle.scene, handle.camera);
              } catch (err) {
                cancelAnimationFrame(raf);
                showError("The 3D view stumbled — the rest of the ship is unaffected. Try the viewpoint buttons, or step back to the Bridge and return.");
              }
            };
            loop();
          } catch (err) {
            showError("This device couldn't start the 3D view — the rest of the ship is unaffected. The bridge, the cabin, and the ship herself are all still here in words and pictures on the other pages.");
          }
        }

        /* Start the fly-in the first time the Bridge page is shown — and only
           then, so nothing autoplays on load. Every route to the Bridge
           (nav tabs, go-to buttons, Eve's spoken directions) passes through
           showPage, so the hook lives there. */
        var origShowPage = window.showPage;
        if (typeof origShowPage === "function") {
          window.showPage = function (id) {
            origShowPage(id);
            if (id === "bridge") initBridge3D();
          };
        }
        var bridgePageEl = document.getElementById("page-bridge");
        if (bridgePageEl && bridgePageEl.classList.contains("active")) initBridge3D();
      })();

    