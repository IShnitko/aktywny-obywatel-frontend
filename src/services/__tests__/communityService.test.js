// communityService.test.js — klient modułu community
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../config/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

import api from '../../config/api';
import { communityService } from '../communityService';

describe('communityService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('pobiera stan kwalifikacji zgłoszenia (WF-39)', async () => {
    api.get.mockResolvedValue({ data: { result: 'APPROVED' } });
    const data = await communityService.getAssessment(10);
    expect(api.get).toHaveBeenCalledWith('/api/complaints/10/assessment');
    expect(data.result).toBe('APPROVED');
  });

  it('wysyła głos w konsultacji (WF-36)', async () => {
    await communityService.vote(10, 'POSSIBLE_BY_RESIDENTS');
    expect(api.post).toHaveBeenCalledWith('/api/complaints/10/assessment/vote', {
      option: 'POSSIBLE_BY_RESIDENTS',
    });
  });

  it('gość dostaje wyłącznie liczbę wiadomości (WF-42)', async () => {
    api.get.mockResolvedValue({ data: { messageCount: 7 } });
    const page = await communityService.getMessages(10);
    expect(page.guestCount).toBe(7);
    expect(page.messages).toEqual([]);
  });

  it('wczytuje stronę wiadomości z kursorem (WF-45)', async () => {
    api.get.mockResolvedValue({ data: { messages: [{ id: 1 }], nextCursor: 1 } });
    const page = await communityService.getMessages(10, 30);
    expect(api.get).toHaveBeenCalledWith('/api/complaints/10/messages', { params: { before: 30 } });
    expect(page.nextCursor).toBe(1);
  });

  it('publikuje wiadomość z opcjonalną odpowiedzią (WF-43, WF-48)', async () => {
    api.post.mockResolvedValue({ data: { id: 99 } });
    await communityService.postMessage(10, 'Hej', 5);
    expect(api.post).toHaveBeenCalledWith('/api/complaints/10/messages', {
      content: 'Hej',
      replyToId: 5,
    });
  });

  it('tworzy inicjatywę (WF-52) i deklaruje udział (WF-56)', async () => {
    api.post.mockResolvedValue({ data: { id: 5 } });
    await communityService.createInitiative(10, { title: 'Akcja' });
    expect(api.post).toHaveBeenCalledWith('/api/complaints/10/initiatives', { title: 'Akcja' });

    api.post.mockResolvedValue({ data: { yes: 2 } });
    const summary = await communityService.declareParticipation(5, 'YES');
    expect(api.post).toHaveBeenCalledWith('/api/initiatives/5/declaration', { answer: 'YES' });
    expect(summary.yes).toBe(2);
  });

  it('buduje adres kalendarza iCalendar (WF-64)', () => {
    expect(communityService.calendarUrl(5)).toBe('/api/initiatives/5/calendar.ics');
  });

  it('rozpatruje zgłoszenia w kolejce moderacyjnej (WF-77)', async () => {
    await communityService.resolveReport(3, 'HIDE', 'naruszenie');
    expect(api.post).toHaveBeenCalledWith('/api/moderation/queue/3/resolve', {
      action: 'HIDE',
      note: 'naruszenie',
    });
  });
});
