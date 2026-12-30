jest.mock('../config/prisma', () => ({
  __esModule: true,
  default: {
    conversation: {
      findFirst: jest.fn(),
    },
  },
}));

import prisma from '../config/prisma';
import { getProjectChatContext } from '../services/projectsService';

const mockedFindFirst = prisma.conversation.findFirst as jest.Mock;

describe('getProjectChatContext', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('returns project systemPrompt and documentIds when conversation belongs to a project', async () => {
    mockedFindFirst.mockResolvedValueOnce({
      projectId: 5,
      project: {
        id: 5,
        systemPrompt: 'Always cite Ukrainian law.',
        documents: [{ documentId: 12 }, { documentId: 15 }],
      },
    });

    const ctx = await getProjectChatContext(7, 100);
    expect(ctx).toEqual({
      projectId: 5,
      systemPrompt: 'Always cite Ukrainian law.',
      documentIds: [12, 15],
    });
  });

  it('returns null when conversation has no project or userId is missing', async () => {
    expect(await getProjectChatContext(undefined, 100)).toBeNull();

    mockedFindFirst.mockResolvedValueOnce({
      projectId: null,
      project: null,
    });
    expect(await getProjectChatContext(7, 100)).toBeNull();
  });
});
