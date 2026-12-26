/**
 * Protege lo que se inserta con innerHTML cuando parte del texto viene de fuera
 * (API, RSS, Discord, mensajes de error...).
 */

const ALLOWED_TAGS = new Set([
    'A', 'B', 'BLOCKQUOTE', 'BR', 'CODE', 'DIV', 'EM', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'HR', 'I', 'IMG',
    'LI', 'OL', 'P', 'PRE', 'S', 'SPAN', 'STRONG', 'TABLE', 'TBODY', 'TD', 'TH', 'THEAD', 'TR', 'U', 'UL'
]);

// Estas etiquetas se eliminan junto con todo su contenido
const REMOVED_TAGS = new Set([
    'SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'TEMPLATE', 'NOSCRIPT', 'SVG', 'MATH', 'TEXTAREA', 'SELECT'
]);

const ALLOWED_ATTRIBUTES = {
    '*': ['class'],
    A: ['href'],
    IMG: ['src', 'alt', 'width', 'height']
};

export function escapeHTML(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function isWebUrl(value) {
    try {
        return ['http:', 'https:'].includes(new URL(value).protocol);
    } catch {
        return false;
    }
}

function copySafeNodes(source, target, doc) {
    for (const node of source.childNodes) {
        if (node.nodeType === Node.TEXT_NODE) {
            target.appendChild(doc.createTextNode(node.textContent));
            continue;
        }
        if (node.nodeType !== Node.ELEMENT_NODE) continue;

        const tag = node.tagName.toUpperCase();
        if (REMOVED_TAGS.has(tag)) continue;

        // Una etiqueta no permitida se descarta, pero se conserva su texto
        if (!ALLOWED_TAGS.has(tag)) {
            copySafeNodes(node, target, doc);
            continue;
        }

        const element = doc.createElement(tag);
        for (const name of [...ALLOWED_ATTRIBUTES['*'], ...(ALLOWED_ATTRIBUTES[tag] || [])]) {
            const value = node.getAttribute(name);
            if (value === null) continue;
            if ((name === 'href' || name === 'src') && !isWebUrl(value)) continue;
            element.setAttribute(name, value);
        }
        copySafeNodes(node, element, doc);
        target.appendChild(element);
    }
}

/** Conserva el formato básico y elimina todo lo demás. */
export function sanitizeHTML(html) {
    // El documento de DOMParser no ejecuta scripts ni descarga recursos
    const doc = new DOMParser().parseFromString(String(html ?? ''), 'text/html');
    const container = doc.createElement('div');
    copySafeNodes(doc.body, container, doc);
    return container.innerHTML;
}
