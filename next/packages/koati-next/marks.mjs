/**
 * Which element shows which property, without the section having to say.
 *
 * A section is drawn twice: as it is, and with each property's value wrapped
 * in characters no font draws. Where a wrapped value comes out is where the
 * property shows, so that element gets `data-koati-prop="heading"`. The
 * second drawing is only used when it's the first one exactly, marks aside:
 * a section that cuts, counts or rewrites its copy is left unmarked rather
 * than drawn differently.
 *
 * It's all done to what the components give React, before React draws it, so
 * a component that runs in the browser is handed to React as it is.
 */
import { Fragment, cloneElement, createElement, isValidElement } from 'react';

const [OPEN, MID, CLOSE] = ['\uE000', '\uE001', '\uE002'];
const PATH = '[\\w.%-]+';
const WHOLE = new RegExp(`^${OPEN}(${PATH})${MID}([^${OPEN}${CLOSE}]*)${CLOSE}$`);
const ANY = new RegExp(`${OPEN}${PATH}${MID}|${CLOSE}`, 'g');
const CLIENT = Symbol.for('react.client.reference');
/** Deeper than this, something is drawing itself. */
const DEEPEST = 60;

/** A key as it's written in an attribute or a path, whatever letters it has. */
export const written = (key) => encodeURIComponent(String(key ?? '')).replace(/[.!~*'()]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);

/**
 * The same properties with every value a person fills wrapped, and what each
 * one said, by its path (`heading`, `items.0.title`).
 */
export function wrap(values, props, kinds = ['text', 'rich', 'link', 'image'], path = '', words = {}) {
    const wrapped = Object.fromEntries(
        Object.entries(values).map(([name, value]) => {
            const prop = props.find((p) => p.name === name);
            if (prop?.kind === 'items' && Array.isArray(value)) return [name, value.map((one, i) => (one && typeof one === 'object' ? wrap(one, prop.item, kinds, `${path}${name}.${written(one._key ?? one.key ?? i)}.`, words).wrapped : one))];
            if (!kinds.includes(prop?.kind) || typeof value !== 'string' || value === '') return [name, value];
            words[path + name] = value;

            return [name, OPEN + path + name + MID + value + CLOSE];
        }),
    );

    return { wrapped, words };
}

/**
 * A section from its three drawings: as it is, with every value marked, and
 * with only its copy marked, for one that looks inside an address.
 *
 * @param {string} [section] what its first element says it is
 * @returns {Promise<{ drawn: any, problem?: string, failed: boolean }>} `failed` when something in it wouldn't open
 */
export async function draw(Part, { plain: values, wrapped, copy }, words, section) {
    const missed = [];
    const plain = await open(createElement(Part, values), missed);
    const failed = missed.length > 0;

    for (const way of [wrapped, copy]) {
        // Marks are only ever extra: a section that can't be drawn with them goes without.
        const tree = await open(createElement(Part, way), []);
        if (same(tree, plain)) return { drawn: named(place(tree, words), section), failed };
    }

    return { drawn: named(plain, section), problem: 'changes its copy before showing it, so Koati can’t point at what’s inside it.', failed };
}

const runsHere = (type) => typeof type === 'function' && type.$$typeof !== CLIENT && !type.prototype?.isReactComponent;

/** What's drawn, with the site's own components opened down to their elements. One that won't open is left for React, which says why. */
async function open(node, missed, deep = 0) {
    if (Array.isArray(node)) return Promise.all(node.map((one) => open(one, missed, deep)));
    if (!isValidElement(node)) return node;
    if (runsHere(node.type) && deep < DEEPEST) {
        try {
            const drawn = await open(await node.type(node.props), missed, deep + 1);

            // Its place in a list was the component's.
            return node.key === null ? drawn : createElement(Fragment, { key: node.key }, drawn);
        } catch (error) {
            // Next's own way of saying a page is missing, or has moved.
            if (typeof error?.digest === 'string') throw error;
            missed.push(error);
        }
    }

    return holds(node) ? childed(node, await open(node.props.children, missed, deep)) : node;
}

const holds = (node) => node.props.children !== undefined && node.props.children !== null;

/** The same element with other children. */
const childed = (node, children, more = {}) => cloneElement(node, more, ...(Array.isArray(children) ? children : [children]));

/** Whether two drawings are one, the marks in the first aside. */
function same(marked, plain) {
    if (typeof marked === 'string') return marked.replace(ANY, '') === plain;
    if (typeof marked === 'function' && typeof plain === 'function') return true;
    if (!marked || !plain || typeof marked !== 'object' || typeof plain !== 'object') return Object.is(marked, plain);
    if (isValidElement(marked)) return isValidElement(plain) && marked.type === plain.type && bare(marked.key) === plain.key && same(marked.props, plain.props);
    if (Array.isArray(marked)) return Array.isArray(plain) && marked.length === plain.length && marked.every((one, i) => same(one, plain[i]));
    // A date or an address made while drawing is another one each time.
    if (marked instanceof Date || marked instanceof URL) return marked.constructor === plain.constructor && bare(String(marked)) === String(plain);
    if (![Object.prototype, null].includes(Object.getPrototypeOf(marked))) return marked === plain;
    const keys = Object.keys(marked);

    return keys.length === Object.keys(plain).length && keys.every((key) => Object.hasOwn(plain, key) && same(marked[key], plain[key]));
}

const bare = (value) => (typeof value === 'string' ? value.replace(ANY, '') : value);

/** Any value without its marks. */
function unwrap(value) {
    if (typeof value === 'string') return bare(value);
    if (Array.isArray(value)) return value.map(unwrap);
    if (!value || typeof value !== 'object' || isValidElement(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) return value;

    return Object.fromEntries(Object.entries(value).map(([key, inside]) => [key, unwrap(inside)]));
}

/** The property a value is all of, when it shows what was written. */
function whole(value, words) {
    const [, path, shown] = (typeof value === 'string' && value.match(WHOLE)) || [];

    return path && words[path] === shown ? path : null;
}

function place(node, words) {
    if (Array.isArray(node)) return node.map((one) => place(one, words));
    if (!isValidElement(node)) return unwrap(node);

    const { children, dangerouslySetInnerHTML: html, ...props } = node.props;
    const next = {};
    for (const [name, value] of Object.entries(props)) {
        next[name] = isValidElement(value) || Array.isArray(value) ? place(value, words) : unwrap(value);
        const path = whole(value, words);
        // An address or a description: the attribute shows it.
        if (path && ['href', 'src', 'alt', 'title', 'aria-label'].includes(name)) next[`data-koati-prop-${name}`] = path;
    }
    if (html) next.dangerouslySetInnerHTML = unwrap(html);
    // All the words in an element: the element shows the property.
    const says = whole(html?.__html, words) ?? whole(Array.isArray(children) ? only(children) : children, words);
    if (says && node.type !== Fragment && !props['data-koati-prop']) next['data-koati-prop'] = says;
    // A key can be a title somebody wrote.
    if (node.key !== null) next.key = bare(node.key);

    return holds(node) ? childed(node, place(children, words), next) : cloneElement(node, next);
}

/** The one thing in a list that shows, when there's only one. */
const only = (children) => {
    const shown = children.filter((one) => one !== null && one !== undefined && one !== false && one !== true && !(typeof one === 'string' && !one.trim()));

    return shown.length === 1 ? shown[0] : null;
};

/** What React puts in the page's head, wherever it's drawn. */
const ELSEWHERE = ['link', 'meta', 'script', 'style', 'title'];

/**
 * The section's name on each of its outermost elements. One that starts with
 * something else (what runs in the browser, plain text, nothing at all) has
 * no element here to carry it, so an empty `<template>` before it does.
 */
function named(node, section) {
    if (!section) return node;
    let first;
    const name = (one) => {
        if (Array.isArray(one)) return one.map(name);
        if (one === null || one === undefined || typeof one === 'boolean' || one === '') return one;
        if (typeof one.type === 'symbol') return holds(one) ? childed(one, name(one.props.children)) : one;
        const own = typeof one.type === 'string';
        if (own && ELSEWHERE.includes(one.type)) return one;
        first ??= own ? 'element' : 'other';

        return own ? cloneElement(one, { 'data-koati-section': section }) : one;
    };
    const tree = name(node);

    return first === 'element' ? tree : createElement(Fragment, null, createElement('template', { 'data-koati-section': section }), tree);
}
