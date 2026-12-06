import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ARTIFACT_SANDBOX_CSP,
  isAllowedAppOrigin,
  isAllowedMediaPermissionCheck,
  isAllowedMediaPermissionRequest,
  isSafeExternalUrl,
  shouldOpenExternally,
  UI_CSP,
} from './security';

describe('isAllowedAppOrigin', () => {
  const allowed = ['http://127.0.0.1:4173', 'http://localhost:3000'];

  it('allows listed origins', () => {
    assert.equal(isAllowedAppOrigin('http://127.0.0.1:4173/', allowed), true);
    assert.equal(isAllowedAppOrigin('http://localhost:3000/chat', allowed), true);
  });

  it('denies external and malformed', () => {
    assert.equal(isAllowedAppOrigin('https://evil.example/', allowed), false);
    assert.equal(isAllowedAppOrigin('not-a-url', allowed), false);
  });
});

describe('UI_CSP and ARTIFACT_SANDBOX_CSP', () => {
  it('restricts default-src to self and allows gravatar images', () => {
    assert.match(UI_CSP, /default-src 'self'/);
    assert.match(UI_CSP, /script-src 'self'/);
    assert.match(UI_CSP, /https:\/\/www\.gravatar\.com/);
    assert.match(UI_CSP, /frame-ancestors 'none'/);
    assert.doesNotMatch(UI_CSP, /fonts\.googleapis|fonts\.gstatic/);
    assert.doesNotMatch(ARTIFACT_SANDBOX_CSP, /fonts\.googleapis|fonts\.gstatic/);
  });

  it('isolates artifact sandbox with connect-src none and frame-ancestors self', () => {
    assert.match(ARTIFACT_SANDBOX_CSP, /default-src 'none'/);
    assert.match(ARTIFACT_SANDBOX_CSP, /connect-src 'none'/);
    assert.match(ARTIFACT_SANDBOX_CSP, /frame-ancestors 'self'/);
  });
});

describe('isSafeExternalUrl', () => {
  it('allows http(s) and mailto', () => {
    assert.equal(isSafeExternalUrl('https://example.com/docs'), true);
    assert.equal(isSafeExternalUrl('http://127.0.0.1:5000/api/health'), true);
    assert.equal(isSafeExternalUrl('mailto:support@example.com'), true);
  });

  it('rejects javascript and malformed URLs', () => {
    assert.equal(isSafeExternalUrl('javascript:alert(1)'), false);
    assert.equal(isSafeExternalUrl('file:///etc/passwd'), false);
    assert.equal(isSafeExternalUrl('not-a-url'), false);
  });
});

describe('shouldOpenExternally', () => {
  const allowed = ['http://127.0.0.1:4173', 'http://localhost:3000'];

  it('returns false for allowed app origins so popups do not escape to OS browser', () => {
    assert.equal(shouldOpenExternally('http://127.0.0.1:4173/chat', allowed), false);
    assert.equal(shouldOpenExternally('http://localhost:3000/settings', allowed), false);
  });

  it('returns true for safe external http(s) and mailto URLs', () => {
    assert.equal(shouldOpenExternally('https://example.com/docs', allowed), true);
    assert.equal(shouldOpenExternally('http://127.0.0.1:5000/api/health', allowed), true);
    assert.equal(shouldOpenExternally('mailto:support@example.com', allowed), true);
  });

  it('returns false for unsafe schemes and malformed URLs', () => {
    assert.equal(shouldOpenExternally('file:///etc/passwd', allowed), false);
    assert.equal(shouldOpenExternally('smb://host/share', allowed), false);
    assert.equal(shouldOpenExternally('mypersonalllm://chat/123', allowed), false);
    assert.equal(shouldOpenExternally('javascript:alert(1)', allowed), false);
    assert.equal(shouldOpenExternally('not-a-url', allowed), false);
  });
});

describe('isAllowedMediaPermissionRequest and isAllowedMediaPermissionCheck', () => {
  const allowed = ['http://127.0.0.1:4173', 'http://localhost:3000'];

  it('allows media permission request only for main frame on allowed origin', () => {
    assert.equal(
      isAllowedMediaPermissionRequest(
        'media',
        {
          isMainFrame: true,
          requestingUrl: 'http://127.0.0.1:4173/chat',
          securityOrigin: 'http://127.0.0.1:4173',
        },
        allowed
      ),
      true
    );
    assert.equal(
      isAllowedMediaPermissionRequest(
        'media',
        {
          isMainFrame: true,
          requestingUrl: 'http://localhost:3000/',
        },
        allowed
      ),
      true
    );
  });

  it('denies media permission request from subframes, opaque/empty origins, and non-media permissions', () => {
    assert.equal(
      isAllowedMediaPermissionRequest(
        'media',
        {
          isMainFrame: false,
          requestingUrl: 'http://127.0.0.1:4173/artifact-sandbox.html',
          securityOrigin: 'http://127.0.0.1:4173',
        },
        allowed
      ),
      false
    );
    assert.equal(
      isAllowedMediaPermissionRequest(
        'media',
        {
          isMainFrame: true,
          requestingUrl: 'http://127.0.0.1:4173/artifact-sandbox.html',
          securityOrigin: 'null',
        },
        allowed
      ),
      false
    );
    assert.equal(
      isAllowedMediaPermissionRequest(
        'media',
        {
          isMainFrame: true,
          requestingUrl: '',
        },
        allowed
      ),
      false
    );
    assert.equal(
      isAllowedMediaPermissionRequest(
        'geolocation',
        {
          isMainFrame: true,
          requestingUrl: 'http://127.0.0.1:4173/chat',
          securityOrigin: 'http://127.0.0.1:4173',
        },
        allowed
      ),
      false
    );
  });

  it('allows media permission check only for main frame on allowed origin and fails closed on empty/null/subframe', () => {
    assert.equal(
      isAllowedMediaPermissionCheck(
        'media',
        'http://127.0.0.1:4173',
        { isMainFrame: true, securityOrigin: 'http://127.0.0.1:4173' },
        allowed
      ),
      true
    );
    assert.equal(
      isAllowedMediaPermissionCheck(
        'media',
        'http://127.0.0.1:4173',
        { isMainFrame: false, securityOrigin: 'http://127.0.0.1:4173' },
        allowed
      ),
      false
    );
    assert.equal(
      isAllowedMediaPermissionCheck(
        'media',
        'null',
        { isMainFrame: true, securityOrigin: 'null' },
        allowed
      ),
      false
    );
    assert.equal(
      isAllowedMediaPermissionCheck(
        'media',
        '',
        { isMainFrame: true },
        allowed
      ),
      false
    );
    assert.equal(
      isAllowedMediaPermissionCheck(
        'notifications',
        'http://127.0.0.1:4173',
        { isMainFrame: true, securityOrigin: 'http://127.0.0.1:4173' },
        allowed
      ),
      false
    );
  });
});
