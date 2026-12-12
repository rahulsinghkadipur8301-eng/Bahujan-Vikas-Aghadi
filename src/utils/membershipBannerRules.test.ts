import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  JOIN_JOURNEY_BANNER_DIMENSIONS,
  JOIN_JOURNEY_BANNER_IMAGE_SRC,
  JOIN_JOURNEY_BUTTON_HOTSPOT,
  shouldShowEntranceMembershipModal
} from './membershipBannerRules';

test('shows entrance modal on fresh public website open', () => {
  assert.equal(
    shouldShowEntranceMembershipModal({
      route: 'home',
      search: '',
      hash: '',
      dismissed: false
    }),
    true
  );

  assert.equal(
    shouldShowEntranceMembershipModal({
      route: 'about',
      search: '',
      hash: '',
      dismissed: false
    }),
    true
  );
});

test('hides entrance modal once dismissed', () => {
  assert.equal(
    shouldShowEntranceMembershipModal({
      route: 'home',
      search: '',
      hash: '',
      dismissed: true
    }),
    false
  );
});

test('hides entrance modal on internal ops and event portals', () => {
  assert.equal(
    shouldShowEntranceMembershipModal({
      route: 'ops',
      search: '',
      hash: '',
      dismissed: false
    }),
    false
  );
  assert.equal(
    shouldShowEntranceMembershipModal({
      route: 'event',
      search: '',
      hash: '',
      dismissed: false
    }),
    false
  );
});

test('skips entrance modal on direct membership card, membership anchor, or autostart deep links', () => {
  assert.equal(
    shouldShowEntranceMembershipModal({
      route: 'home',
      search: '?card=BVA-1P22N',
      hash: '',
      dismissed: false
    }),
    false
  );
  assert.equal(
    shouldShowEntranceMembershipModal({
      route: 'home',
      search: '?autostart=1',
      hash: '',
      dismissed: false
    }),
    false
  );
  assert.equal(
    shouldShowEntranceMembershipModal({
      route: 'home',
      search: '',
      hash: '#bva-membership',
      dismissed: false
    }),
    false
  );
});

test('banner asset path is git-tracked for Vercel, exists in public/, and hotspot bounds stay within artwork dimensions', () => {
  assert.equal(JOIN_JOURNEY_BANNER_IMAGE_SRC, '/join_bva_membership_banner.png');
  assert.equal(
    JOIN_JOURNEY_BANNER_IMAGE_SRC.startsWith('/assets/aistudio/'),
    false,
    'Banner image must NOT live in gitignored public/assets/aistudio/'
  );
  const publicFilePath = path.resolve(
    process.cwd(),
    'public',
    JOIN_JOURNEY_BANNER_IMAGE_SRC.replace(/^\//, '')
  );
  assert.equal(fs.existsSync(publicFilePath), true, `Expected banner image at ${publicFilePath}`);
  assert.equal(JOIN_JOURNEY_BANNER_DIMENSIONS.width, 1863);
  assert.equal(JOIN_JOURNEY_BANNER_DIMENSIONS.height, 844);
  assert.ok(JOIN_JOURNEY_BUTTON_HOTSPOT.leftPct > 50 && JOIN_JOURNEY_BUTTON_HOTSPOT.leftPct < 60);
  assert.ok(JOIN_JOURNEY_BUTTON_HOTSPOT.topPct > 60 && JOIN_JOURNEY_BUTTON_HOTSPOT.topPct < 70);
  assert.ok(
    JOIN_JOURNEY_BUTTON_HOTSPOT.leftPct + JOIN_JOURNEY_BUTTON_HOTSPOT.widthPct < 100
  );
  assert.ok(
    JOIN_JOURNEY_BUTTON_HOTSPOT.topPct + JOIN_JOURNEY_BUTTON_HOTSPOT.heightPct < 100
  );
});
