// The first set of illustrations stays attached to the same groups by ID.
const illustratedClasses = [
  'd50040a2-92a7-56e1-9b4f-e01aa2cb534a',
  '0c3c1889-c91f-5a62-952c-616e13bd8483',
  '94e5c962-81bf-52b0-8898-3315ff7c8ef0',
  '73d68979-9951-58e4-ab3b-7b26b13a3319',
  '417735c4-b99e-5b14-915f-f0555d381b29',
  '40b82926-9a2a-49e3-80e8-d19de611447e',
  '9aaa15b4-e726-4163-bd54-b4b1d566cf16',
  'a9e290e9-a014-4403-ac1e-ec0f6e32ef79',
  '1dd92270-4e1a-4c84-b0ae-cef57c38259e',
  '1373c734-af28-4aa4-9c03-e4a39b1b0979',
  '0e7d4f90-5bd4-409d-9728-39fc9faf0e9e',
  '295b19d3-de1f-4be8-8899-23ea8f6d6f1a',
  '486c15d1-11fd-4db2-8230-8f606962a90f',
  '248d5a9f-0f0d-4072-85a3-c717a9fa2e3a',
  '9c93248e-a434-4147-a40a-9c5096bdc51a',
  '7aa2e815-44f6-43cb-bb7b-fb8e4289515a',
  '6e4add8c-8ede-4065-b532-ba9e8f2bd41f',
  '9e985440-7ca4-4ed1-8701-706165f36f08',
  '93c3c3ea-777c-4e8f-855b-d6775efca24d',
  '784c63ac-aa1e-41a0-b40d-1d53f2d065bc',
  '2e932bb8-d1ce-4962-ac45-f497eb818956',
  '77c1ab6c-0e8a-4e2a-b914-d7867560c96a',
  'e2fecf78-e69e-414a-bd47-efcce31cf558',
  '1da43835-b174-4c6f-8fa3-355917af9a65',
  '20abad7e-97d8-4d45-ad1b-493f8ae1c0e9',
  'ef19d255-6123-48e9-a3e7-b2744461890e',
  'cb5ff07c-9b6f-4dc8-a64c-cb48707008b2',
  '029c1397-2d72-403e-b267-2d29a7d5ff59',
  '31443490-f73f-42a4-80a6-ef1d2ab3ee8d',
  'b5e0b370-7603-42fc-9e73-69f8b8c17feb',
  'fa73d3cb-e0ba-4712-9994-dcfa7b34d607',
  'c86f4953-9807-423f-af6b-a458cbce2986',
  '766cc564-64ef-4d01-9c3b-f5bbe35014a1',
  '433924fc-c2fb-48ff-b82b-1acb216b4d76',
  '8145e27b-df81-4e23-b639-5caaeef80576',
  '6e7aeba1-d1e3-4311-bf43-64bb38ff1ffb',
  '241cb0ce-c521-4e38-93a6-37034d482cbd',
  'af662a0f-ffef-490e-8132-792423684618',
  '9ca67e2b-4c71-4466-a13b-c9358bd87ec3',
  '1eeadeac-c0ec-4d70-a7b8-25ec55853c29',
];

const illustrationCount = 16;
// An odd multiplier coprime to 16 distributes the artwork across the grid.
const illustrationSlots = new Map(illustratedClasses.map((id, index) =>
  [id, (5 * index) % illustrationCount]));

function classIllustrations(row) {
  const fixed = illustrationSlots.get(row.id);
  if (fixed !== undefined) return [fixed];
  // A new class gets a fixed two-illustration composition based on its row.
  const index = row.art_order - 1;
  return [index % illustrationCount, Math.floor(index / illustrationCount) % illustrationCount];
}
