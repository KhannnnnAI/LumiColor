(function (global) {
    'use strict';

    const App = (global.BridgeApp = global.BridgeApp || {});

    /** Copy text using the modern Clipboard API with legacy fallback */
    function copyText(text, label, onSuccess, onError) {
        const fallbackCopy = () => {
            try {
                const ta = document.createElement('textarea');
                ta.value = text;
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.focus();
                ta.select();
                const ok = document.execCommand('copy');
                document.body.removeChild(ta);
                if (ok && onSuccess) onSuccess(label, text);
                else if (!ok && onError) onError();
            } catch (err) {
                if (onError) onError();
            }
        };

        if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
            global.navigator.clipboard.writeText(text)
                .then(() => {
                    if (onSuccess) onSuccess(label, text);
                })
                .catch(fallbackCopy);
        } else {
            fallbackCopy();
        }
    }

    /** Generate a valid Adobe Swatch Exchange (.ase) binary file */
    function buildAseBlob(items, paper) {
        let totalBytes = 12;
        const blocks = items.map((c) => {
            const name = `${c.codeBase} ${paper}`;
            const lenWithNull = name.length + 1;
            const dataLen = 2 + lenWithNull * 2 + 4 + 12 + 2;
            totalBytes += 6 + dataLen;
            return { name, lenWithNull, dataLen, r: c.rn, g: c.gn, b: c.bn };
        });

        const buf = new ArrayBuffer(totalBytes);
        const view = new DataView(buf);
        let off = 0;

        // Signature "ASEF", Version 1.0, Block count
        view.setUint8(off++, 0x41);
        view.setUint8(off++, 0x53);
        view.setUint8(off++, 0x45);
        view.setUint8(off++, 0x46);
        view.setUint32(off, 0x00010000, false); off += 4;
        view.setUint32(off, blocks.length, false); off += 4;

        blocks.forEach((b) => {
            view.setUint16(off, 0x0001, false); off += 2;
            view.setUint32(off, b.dataLen, false); off += 4;
            view.setUint16(off, b.lenWithNull, false); off += 2;
            for (let i = 0; i < b.name.length; i++) {
                view.setUint16(off, b.name.charCodeAt(i), false); off += 2;
            }
            view.setUint16(off, 0x0000, false); off += 2;
            view.setUint8(off++, 0x52); // 'R'
            view.setUint8(off++, 0x47); // 'G'
            view.setUint8(off++, 0x42); // 'B'
            view.setUint8(off++, 0x20); // ' '
            view.setFloat32(off, b.r, false); off += 4;
            view.setFloat32(off, b.g, false); off += 4;
            view.setFloat32(off, b.b, false); off += 4;
            view.setUint16(off, 0x0002, false); off += 2;
        });

        return new Blob([buf], { type: 'application/octet-stream' });
    }

    function exportSwatches(fmt, items, paper, activeBits) {
        const suffix = paper || 'U';
        const bits = activeBits || (items[0] && items[0].bits) || 8;
        let blob;
        let filename;

        if (fmt === 'ase') {
            blob = buildAseBlob(items, suffix);
            filename = `lumi_colors_${bits}bit_${suffix}.ase`;
        } else if (fmt === 'css') {
            const lines = [
                `/* LUMI COLORS Swatches (${bits}-bit/channel · ${suffix}) */`,
                ':root {',
                ...items.map(
                    (c) => `  --${c.codeBase.toLowerCase()}-${suffix.toLowerCase()}: ${c.hex8}; /* ${bits}-bit RGB(${c.rB},${c.gB},${c.bB}) | CMYK: ${c.cPct}% ${c.mPct}% ${c.yPct}% ${c.kPct}% */`
                ),
                '}'
            ];
            blob = new Blob([lines.join('\n')], { type: 'text/css;charset=utf-8' });
            filename = `lumi_colors_${bits}bit_${suffix}.css`;
        } else if (fmt === 'json') {
            const data = items.map((c) => ({
                code: `${c.codeBase} ${suffix}`,
                bitDepth: c.bits,
                hex8: c.hex8,
                rgb8: [c.r8, c.g8, c.b8],
                rgbBit: [c.rB, c.gB, c.bB],
                hexActive: c.hexActive,
                bitIndex: c.bitIndex.toString(),
                cmyk: { c: c.cPct, m: c.mPct, y: c.yPct, k: c.kPct },
                printPreviewHex: c.printHex,
                deltaE: Number(c.deltaE.toFixed(2)),
                printAccuracy: c.printStatus.label
            }));
            blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
            filename = `lumi_colors_${bits}bit_${suffix}.json`;
        } else {
            const header = 'Code,BitDepth,HEX8,R8,G8,B8,R_Bit,G_Bit,B_Bit,BitIndex,C,M,Y,K,PrintPreviewHEX,DeltaE,PrintAccuracy';
            const rows = items.map(
                (c) =>
                    `${c.codeBase} ${suffix},${c.bits},${c.hex8},${c.r8},${c.g8},${c.b8},${c.rB},${c.gB},${c.bB},${c.bitIndex},${c.cPct},${c.mPct},${c.yPct},${c.kPct},${c.printHex},${c.deltaE.toFixed(2)},"${c.printStatus.label}"`
            );
            blob = new Blob(['\uFEFF' + [header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8' });
            filename = `lumi_colors_${bits}bit_${suffix}.csv`;
        }

        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);

        return { count: items.length, filename };
    }

    App.Exporter = {
        copyText,
        buildAseBlob,
        exportSwatches
    };
})(window);
