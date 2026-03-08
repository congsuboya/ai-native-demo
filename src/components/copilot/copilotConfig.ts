export type ThreadId = 'thread---a' | 'thread---b' | 'thread---c';

export const THREAD_OPTIONS: { id: ThreadId; label: string }[] = [
  { id: 'thread---a', label: 'Thread A' },
  { id: 'thread---b', label: 'Thread B' },
  { id: 'thread---c', label: 'Thread C' },
];

export function createChatLabels(
  title: string,
  welcomeMessageText: string,
  chatInputPlaceholder: string,
) {
  return {
    modalHeaderTitle: title,
    welcomeMessageText,
    chatInputPlaceholder,
  };
}
