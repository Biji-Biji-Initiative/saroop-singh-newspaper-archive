-- Thirty-five versions of the family's photographs were left out of the archive when it
-- moved in July 2026: 22 stayed behind in git and 13 in a folder git ignores. This adds
-- them beside the 36 that came along, so the family can star, arrange and hide them like
-- the others. Nothing that is already there changes, and a photograph the archive does
-- not hold is skipped.
--
-- output_sha256 is the checksum of the full-size file. The archive serves its web copy
-- from content/photographs, listed in content/versions.json with the name of each
-- version and the instructions it was made with.
WITH found (id, image_id, output_sha256, recipe, provider, model, place) AS (
  VALUES
    ('recovered-a5f121d2e5186941', '164c301b-5499-48d3-9acf-58b1a3ea3d20', 'a5f121d2e51869412b4c7ce4450646dfdd8839d827cf2a597b2fb61bdf7752fa', 'historical-cinematic-golden-hour-vintage-photo-restoration', 'google', 'gemini-2.5-flash-image-preview', 1),
    ('recovered-6a20c557f3d81cd0', '164c301b-5499-48d3-9acf-58b1a3ea3d20', '6a20c557f3d81cd0929d60cbbef477f2c9edebbc76878a3638bed61bd311531c', 'historical-hyper-realistic-modern-reshoot-of-vintage-scene', 'google', 'gemini-2.5-flash-image-preview', 2),
    ('recovered-1464f4451743c5f6', '164c301b-5499-48d3-9acf-58b1a3ea3d20', '1464f4451743c5f6f81e0999f350025ddcffc2e1c0497d57509d100a2c083282', 'historical-photorealistic-3d-scene-reconstruction-from-vintage-photo-blueprint', 'google', 'gemini-2.5-flash-image-preview', 3),
    ('recovered-528bc38af15e957d', '164c301b-5499-48d3-9acf-58b1a3ea3d20', '528bc38af15e957d5b40cc92aea3c1f9ceabb437ae37fc72e6c2d574ce35571a', 'historical-vintage-blueprint-to-digital-hyper-realism-a-modern-restoration', 'google', 'gemini-2.5-flash-image-preview', 4),
    ('recovered-a5fdde5838bf2486', '164c301b-5499-48d3-9acf-58b1a3ea3d20', 'a5fdde5838bf24867d218e9108ede1fe22d6b7cf07dff6c8654c3fad928c0fa3', 'historical-vintage-blueprint-to-hyper-realistic-digital-restoration', 'google', 'gemini-2.5-flash-image-preview', 5),
    ('recovered-92f80b621eca5b94', '164c301b-5499-48d3-9acf-58b1a3ea3d20', '92f80b621eca5b9426e3c012a835426c37c20572ab3c68e4c72d7543fd784500', 'historical-vintage-photo-remake-hyper-realistic-modern-portrait-restoration', 'google', 'gemini-2.5-flash-image-preview', 6),
    ('recovered-fa1750b63b03e162', '164c301b-5499-48d3-9acf-58b1a3ea3d20', 'fa1750b63b03e162e2d1d4f29a732e8c58a4ce391d558e007e08ae5abbda25f7', 'historical-vintage-photo-reshoot-cinematic-golden-hour-restoration', 'google', 'gemini-2.5-flash-image-preview', 7),
    ('recovered-623c9a57f73cd94a', '164c301b-5499-48d3-9acf-58b1a3ea3d20', '623c9a57f73cd94a730b974ae406d3b6bdd4f816d96fcbcbe46a1c779ab13902', 'historical-vintage-photo-restoration-photorealistic-color-image-with-modern-detail', 'google', 'gemini-2.5-flash-image-preview', 8),
    ('recovered-7164ca38590d3064', '164c301b-5499-48d3-9acf-58b1a3ea3d20', '7164ca38590d30649096a0e038e2ac126ca567a91d2d3ac7f1c7c4f3850bfa95', 'historical-vintage-photo-to-modern-hyper-realistic-portrait-restoration', 'google', 'gemini-2.5-flash-image-preview', 9),
    ('recovered-1e5c182914b4093f', '164c301b-5499-48d3-9acf-58b1a3ea3d20', '1e5c182914b4093f4c23c5917709078294cf52fb248848dcc5534ebdf11b7919', 'historical-vintage-photo-to-photorealistic-3d-scene-reconstruction', 'google', 'gemini-2.5-flash-image-preview', 10),
    ('recovered-d12741b6ba1dfb99', '164c301b-5499-48d3-9acf-58b1a3ea3d20', 'd12741b6ba1dfb999afe062cbb2d7f35d2025ee1898935389fa6257e7aef699f', 'historical-vintage-scene-modern-photoshoot-hyper-realistic-restoration', 'google', 'gemini-2.5-flash-image-preview', 11),
    ('recovered-45e84e5150e9f483', '403133f1-a5fc-4f99-8316-27a25b1680ae', '45e84e5150e9f4830adff30452a2fffe7e1a2a7b328026f075e1fb271571ac9b', 'historical-cinematic-golden-hour-vintage-photo-restoration', 'google', 'gemini-2.5-flash-image-preview', 12),
    ('recovered-d9bd4d6f0106b44e', '403133f1-a5fc-4f99-8316-27a25b1680ae', 'd9bd4d6f0106b44e3be22891ef4a5ee4e34b7b79c9776534ca223842959fe386', 'historical-hyper-realistic-modern-reshoot-of-vintage-scene', 'google', 'gemini-2.5-flash-image-preview', 13),
    ('recovered-4b4bd1f34835e831', '403133f1-a5fc-4f99-8316-27a25b1680ae', '4b4bd1f34835e831ae80d5d0cbeb8ef5abc3da574c7634d0e9a1bdf0db6fcac6', 'historical-photorealistic-3d-scene-reconstruction-from-vintage-photo-blueprint', 'google', 'gemini-2.5-flash-image-preview', 14),
    ('recovered-560f26bc66681d27', '403133f1-a5fc-4f99-8316-27a25b1680ae', '560f26bc66681d278fde1395fcc757323126b1b4ac6361078e0bedf6b424a876', 'historical-vintage-blueprint-to-digital-hyper-realism-a-modern-restoration', 'google', 'gemini-2.5-flash-image-preview', 15),
    ('recovered-98b2b1d4e8275abe', '403133f1-a5fc-4f99-8316-27a25b1680ae', '98b2b1d4e8275abe634a4d0dc988acbd6ef1233b5de3414eb83d3726db4c76f5', 'historical-vintage-blueprint-to-hyper-realistic-digital-restoration', 'google', 'gemini-2.5-flash-image-preview', 16),
    ('recovered-6a9cf775a2840da9', '403133f1-a5fc-4f99-8316-27a25b1680ae', '6a9cf775a2840da942213098a2a98d68c316abf864a7eb82b0c1a121c71d4fe5', 'historical-vintage-photo-remake-hyper-realistic-modern-portrait-restoration', 'google', 'gemini-2.5-flash-image-preview', 17),
    ('recovered-713e318ed4d196e7', '403133f1-a5fc-4f99-8316-27a25b1680ae', '713e318ed4d196e7c4f763b10a84c5157be9e57b52d1e7500ce6687116f85a57', 'historical-vintage-photo-reshoot-cinematic-golden-hour-restoration', 'google', 'gemini-2.5-flash-image-preview', 18),
    ('recovered-67afb84d3c7870a9', '403133f1-a5fc-4f99-8316-27a25b1680ae', '67afb84d3c7870a98c13573001950880c8042110618ca01dc9809c61b8dae0ca', 'historical-vintage-photo-restoration-photorealistic-color-image-with-modern-detail', 'google', 'gemini-2.5-flash-image-preview', 19),
    ('recovered-e28857e4c8b502d4', '403133f1-a5fc-4f99-8316-27a25b1680ae', 'e28857e4c8b502d4938508c57fc369c9b9d0834a3b7c2805fa18770437578205', 'historical-vintage-photo-to-modern-hyper-realistic-portrait-restoration', 'google', 'gemini-2.5-flash-image-preview', 20),
    ('recovered-2ac662a47e347fc5', '403133f1-a5fc-4f99-8316-27a25b1680ae', '2ac662a47e347fc5d09be4a8e98186a7ea12856e3b0c5602f8505fd9484e8aa3', 'historical-vintage-photo-to-photorealistic-3d-scene-reconstruction', 'google', 'gemini-2.5-flash-image-preview', 21),
    ('recovered-8b0ae951bde63702', '403133f1-a5fc-4f99-8316-27a25b1680ae', '8b0ae951bde637027278f6e09dfdeaba97ed1413df413180d6ba6b9cf59e20bf', 'historical-vintage-scene-modern-photoshoot-hyper-realistic-restoration', 'google', 'gemini-2.5-flash-image-preview', 22),
    ('recovered-dae3cef7e7ec135e', 'b9c8894f-d427-4bad-aa4e-3e3d85e28c0c', 'dae3cef7e7ec135e1a4b12e7481e50852b037f0f1b73edb90593f0ab91a2b418', 'historical-gemini-app', 'historical-import', 'not-recorded', 23),
    ('recovered-ec73a38bc0866d47', 'b9c8894f-d427-4bad-aa4e-3e3d85e28c0c', 'ec73a38bc0866d476e926d9c821cba2afcf54cca1b09d3b465e3f9a221add53e', 'historical-retouched-colour', 'historical-import', 'not-recorded', 24),
    ('recovered-7c829eea5de142e9', 'b9c8894f-d427-4bad-aa4e-3e3d85e28c0c', '7c829eea5de142e98c864d3abe062e0aba1be9586a3284b8d3fdba4ccf433644', 'historical-retouched-colour', 'historical-import', 'not-recorded', 25),
    ('recovered-1b3d1b7c510fe2a0', 'b9c8894f-d427-4bad-aa4e-3e3d85e28c0c', '1b3d1b7c510fe2a0d5be19b520df406b4524c9244662b057346e40b1bb42d385', 'historical-retouched-colour', 'historical-import', 'not-recorded', 26),
    ('recovered-75ecfc155448af80', 'b9c8894f-d427-4bad-aa4e-3e3d85e28c0c', '75ecfc155448af80b248b158a76586819fb9bd9d4d72753dcd27964fcaf0bb2c', 'historical-retouched-colour', 'historical-import', 'not-recorded', 27),
    ('recovered-31f18ce43b9f82df', 'b9c8894f-d427-4bad-aa4e-3e3d85e28c0c', '31f18ce43b9f82df6a29aa292863ea4b22d5e311f4e61bbea5e18a6dfc59973c', 'historical-retouched-colour', 'historical-import', 'not-recorded', 28),
    ('recovered-7f360e6a2f5b97ce', 'b9c8894f-d427-4bad-aa4e-3e3d85e28c0c', '7f360e6a2f5b97ce06aabc76927ffdea46bba16d6468b90cc2d3506774a449d9', 'historical-retouched-colour', 'historical-import', 'not-recorded', 29),
    ('recovered-ef3702bad8c54f9f', 'b9c8894f-d427-4bad-aa4e-3e3d85e28c0c', 'ef3702bad8c54f9f261c34b1acedcc581f881bdcbfa95f20fd0b22c8ee560969', 'historical-sharpened', 'historical-import', 'not-recorded', 30),
    ('recovered-61d43b742f66c05d', 'b9c8894f-d427-4bad-aa4e-3e3d85e28c0c', '61d43b742f66c05db8bb1c28793d57fcff52d1177d59d1c79b0c20e53772f41e', 'historical-sharpened', 'historical-import', 'not-recorded', 31),
    ('recovered-65bd1082a6f6ad17', 'b9c8894f-d427-4bad-aa4e-3e3d85e28c0c', '65bd1082a6f6ad1724751c4ce5f544ec60cc637838092f35d4af3c33cb84284f', 'historical-sharpened', 'historical-import', 'not-recorded', 32),
    ('recovered-6e5491f08bf9b56c', 'b9c8894f-d427-4bad-aa4e-3e3d85e28c0c', '6e5491f08bf9b56c554e55a65b6f9f58091d4533159d88e8ba492cc33aafecd8', 'historical-sharpened', 'historical-import', 'not-recorded', 33),
    ('recovered-a81f184567eebab2', 'b9c8894f-d427-4bad-aa4e-3e3d85e28c0c', 'a81f184567eebab2f59a8c0b7efd8bdd58e0eb47945e12ce7873f83eb3eb74da', 'historical-sharpened', 'historical-import', 'not-recorded', 34),
    ('recovered-d39f4e08f45ef97e', 'b9c8894f-d427-4bad-aa4e-3e3d85e28c0c', 'd39f4e08f45ef97edf4d6fcc801d2bff9a29d0c7a3ccb8d58de227a87457ae6f', 'historical-sharpened', 'historical-import', 'not-recorded', 35)
)
INSERT INTO restoration_runs (
  id, image_id, provider, model, recipe, prompt, output_key, output_type, output_sha256,
  intervention_class, prompt_version, review_status, published_at, status, created_by, created_at
)
SELECT
  found.id, found.image_id, found.provider, found.model, found.recipe,
  'See content/version-prompts.json.',
  'recovered-versions/' || found.output_sha256 || '.webp', 'image/webp', found.output_sha256,
  'historical-study', 'not-recorded', 'recovered-historical',
  '2027-01-02T00:00:00.000Z', 'ready', 'recovered-versions/v1',
  '2027-01-02T00:00:00.' || printf('%03d', found.place) || 'Z'
FROM found
JOIN archive_images ON archive_images.id = found.image_id
WHERE NOT EXISTS (
  SELECT 1 FROM restoration_runs WHERE restoration_runs.output_sha256 = found.output_sha256
);
--> statement-breakpoint
INSERT INTO archive_events (id, image_id, event_type, actor, detail, created_at)
SELECT
  'recovered-versions/v1:' || id, image_id, 'restoration:recovered-historical-published',
  'recovered-versions/v1', json_object('runId', id), '2027-01-02T00:00:00.000Z'
FROM restoration_runs
WHERE created_by = 'recovered-versions/v1';
