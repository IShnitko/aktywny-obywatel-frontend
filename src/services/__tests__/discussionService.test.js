import { describe, it, expect } from 'vitest';
import { buildDiscussionUrl, parseDiscussionMessage } from '../discussionService';

describe('discussionService', () => {
    it('builds a ws URL from an http base', () => {
        expect(buildDiscussionUrl(42, 'http://localhost:8080')).toBe('ws://localhost:8080/ws/discussions/42');
    });

    it('builds a wss URL from an https base', () => {
        expect(buildDiscussionUrl(7, 'https://localhost:8443')).toBe('wss://localhost:8443/ws/discussions/7');
    });

    it('parses a valid message and applies defaults', () => {
        const msg = parseDiscussionMessage(JSON.stringify({ text: 'Cześć' }));
        expect(msg.text).toBe('Cześć');
        expect(msg.author).toBe('Gość');
    });

    it('ignores malformed or empty messages', () => {
        expect(parseDiscussionMessage('not json')).toBeNull();
        expect(parseDiscussionMessage(JSON.stringify({ text: '  ' }))).toBeNull();
        expect(parseDiscussionMessage(JSON.stringify({ author: 'A' }))).toBeNull();
    });
});
