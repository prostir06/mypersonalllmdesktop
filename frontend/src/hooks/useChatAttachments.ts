import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type Dispatch,
  type RefObject,
  type SetStateAction,
} from 'react';
import { toast } from 'react-toastify';
import { processChatImage } from '../utils/imageCompressor';
import type { AxiosError } from 'axios';
import { chatAPI } from '../services/api';
import type { ChatAttachmentPayload } from '../types/api';
import type { AttachedImage } from './useChatStream';
import { translateCurrent } from '../i18n/messages';

function revokeBlobUrl(url: string | null | undefined) {
  if (
    url &&
    url.startsWith('blob:') &&
    typeof URL.revokeObjectURL === 'function'
  ) {
    URL.revokeObjectURL(url);
  }
}

type UseChatAttachmentsResult = {
  attachedImage: AttachedImage;
  setAttachedImage: Dispatch<SetStateAction<AttachedImage>>;
  chatAttachments: ChatAttachmentPayload[];
  setChatAttachments: Dispatch<SetStateAction<ChatAttachmentPayload[]>>;
  handleImageAttach: (e: ChangeEvent<HTMLInputElement>) => void;
  handleFileAttach: (e: ChangeEvent<HTMLInputElement>) => Promise<void>;
  clearAttachedImage: () => void;
  removeAttachment: (index: number) => void;
  imageInputRef: RefObject<HTMLInputElement | null>;
  chatFileInputRef: RefObject<HTMLInputElement | null>;
};

export function useChatAttachments(): UseChatAttachmentsResult {
  const [attachedImage, setAttachedImage] = useState<AttachedImage>(null);
  const [chatAttachments, setChatAttachments] = useState<
    ChatAttachmentPayload[]
  >([]);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const chatFileInputRef = useRef<HTMLInputElement>(null);
  const activeObjectUrlRef = useRef<string | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    const nextUrl = attachedImage?.url ?? null;
    if (activeObjectUrlRef.current && activeObjectUrlRef.current !== nextUrl) {
      revokeBlobUrl(activeObjectUrlRef.current);
    }
    activeObjectUrlRef.current = nextUrl;
  }, [attachedImage]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      revokeBlobUrl(activeObjectUrlRef.current);
      activeObjectUrlRef.current = null;
    };
  }, []);

  const handleImageAttach = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error(translateCurrent('hooksUi.attachments.invalidImageType'));
      return;
    }
    processChatImage(file)
      .then((processed) => {
        if (!mountedRef.current) {
          revokeBlobUrl(processed.url);
          return;
        }
        revokeBlobUrl(activeObjectUrlRef.current);
        activeObjectUrlRef.current = processed.url;
        setAttachedImage(processed);
        toast.info(translateCurrent('hooksUi.attachments.imageAdded'));
      })
      .catch((err: unknown) => {
        if (!mountedRef.current) return;
        const msg =
          err instanceof Error
            ? err.message
            : translateCurrent('hooksUi.attachments.imageProcessError');
        toast.error(msg);
      });
    if (imageInputRef.current) imageInputRef.current.value = '';
  }, []);

  const clearAttachedImage = useCallback(() => {
    revokeBlobUrl(activeObjectUrlRef.current ?? attachedImage?.url);
    activeObjectUrlRef.current = null;
    setAttachedImage(null);
  }, [attachedImage]);

  const handleFileAttach = useCallback(
    async (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const allowed =
        /\.(pdf|xlsx|txt|md)$/i.test(file.name) ||
        [
          'application/pdf',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'text/plain',
          'text/markdown',
        ].includes(file.type);
      if (!allowed) {
        toast.error(translateCurrent('hooksUi.attachments.invalidDocType'));
        return;
      }
      if (chatAttachments.length >= 5) {
        toast.warn(translateCurrent('hooksUi.attachments.maxAttachments'));
        return;
      }
      try {
        const formData = new FormData();
        formData.append('file', file);
        const res = await chatAPI.uploadAttachment(formData);
        if (!mountedRef.current) return;
        const resolvedFilename = res.data.filename || file.name;
        setChatAttachments((prev) => [
          ...prev,
          { filename: resolvedFilename, content: res.data.content },
        ]);
        toast.success(
          res.data.truncated
            ? translateCurrent('hooksUi.attachments.fileAddedTruncated', {
                chars: res.data.chars,
              })
            : translateCurrent('hooksUi.attachments.fileAdded')
        );
      } catch (err: unknown) {
        if (!mountedRef.current) return;
        const ax = err as AxiosError<{ error?: string }>;
        console.warn('Chat attachment upload failed:', err);
        toast.error(ax.response?.data?.error || translateCurrent('hooksUi.attachments.fileProcessError'));
      }
      if (chatFileInputRef.current) chatFileInputRef.current.value = '';
    },
    [chatAttachments.length]
  );

  const removeAttachment = useCallback((index: number) => {
    setChatAttachments((prev) => prev.filter((_, idx) => idx !== index));
  }, []);

  return {
    attachedImage,
    setAttachedImage,
    chatAttachments,
    setChatAttachments,
    handleImageAttach,
    handleFileAttach,
    clearAttachedImage,
    removeAttachment,
    imageInputRef,
    chatFileInputRef,
  };
}
