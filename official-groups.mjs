const importName = 'named-classes-split-ielts-2026-11-18';
const officialGroups = [
  {
    "id": "d50040a2-92a7-56e1-9b4f-e01aa2cb534a",
    "code": "LC-01-6.5",
    "name": "雅思一班",
    "language": "雅思",
    "level": "6.5",
    "schedule": [
      {
        "day": 1,
        "start": "18:00",
        "end": "20:00"
      },
      {
        "day": 3,
        "start": "18:00",
        "end": "20:00"
      },
      {
        "day": 5,
        "start": "20:00",
        "end": "22:00"
      }
    ],
    "capacity": 10
  },
  {
    "id": "0c3c1889-c91f-5a62-952c-616e13bd8483",
    "code": "LC-02-6.5",
    "name": "雅思二班",
    "language": "雅思",
    "level": "6.5",
    "schedule": [
      {
        "day": 1,
        "start": "20:00",
        "end": "22:00"
      },
      {
        "day": 5,
        "start": "20:00",
        "end": "22:00"
      }
    ],
    "capacity": 10
  },
  {
    "id": "94e5c962-81bf-52b0-8898-3315ff7c8ef0",
    "code": "LC-03-6.5",
    "name": "雅思三班",
    "language": "雅思",
    "level": "6.5",
    "schedule": [
      {
        "day": 3,
        "start": "20:00",
        "end": "22:00"
      },
      {
        "day": 6,
        "start": "20:00",
        "end": "22:00"
      }
    ],
    "capacity": 10
  },
  {
    "id": "f4c6f17a-77cc-5269-a9e4-cd56c909dd9c",
    "code": "LC-04-6.5",
    "name": "雅思四班",
    "language": "雅思",
    "level": "6.5",
    "schedule": [
      {
        "day": 4,
        "start": "20:00",
        "end": "22:00"
      },
      {
        "day": 7,
        "start": "18:00",
        "end": "20:00"
      }
    ],
    "capacity": 10
  },
  {
    "id": "3cedd2c1-0d27-54f7-8059-a3e205443a9b",
    "code": "LC-01-7.5",
    "name": "雅思五班",
    "language": "雅思",
    "level": "7.5",
    "schedule": [
      {
        "day": 1,
        "start": "18:00",
        "end": "20:00"
      },
      {
        "day": 3,
        "start": "18:00",
        "end": "20:00"
      },
      {
        "day": 5,
        "start": "18:00",
        "end": "20:00"
      }
    ],
    "capacity": 10
  },
  {
    "id": "73d68979-9951-58e4-ab3b-7b26b13a3319",
    "code": "LC-02-7.5",
    "name": "雅思六班",
    "language": "雅思",
    "level": "7.5",
    "schedule": [
      {
        "day": 1,
        "start": "20:00",
        "end": "22:00"
      },
      {
        "day": 5,
        "start": "20:00",
        "end": "22:00"
      }
    ],
    "capacity": 10
  },
  {
    "id": "14742275-1e57-5342-9297-2a6e7cd55d3b",
    "code": "LC-03-7.5",
    "name": "雅思七班",
    "language": "雅思",
    "level": "7.5",
    "schedule": [
      {
        "day": 3,
        "start": "20:00",
        "end": "22:00"
      },
      {
        "day": 6,
        "start": "20:00",
        "end": "22:00"
      }
    ],
    "capacity": 10
  },
  {
    "id": "417735c4-b99e-5b14-915f-f0555d381b29",
    "code": "LC-04-7.5",
    "name": "雅思八班",
    "language": "雅思",
    "level": "7.5",
    "schedule": [
      {
        "day": 4,
        "start": "20:00",
        "end": "22:00"
      },
      {
        "day": 7,
        "start": "18:00",
        "end": "20:00"
      }
    ],
    "capacity": 10
  },
  {
    "id": "a9e290e9-a014-4403-ac1e-ec0f6e32ef79",
    "code": "LC-05",
    "name": "口语一班",
    "language": "英语口语",
    "level": "A1/A2",
    "schedule": [
      {
        "day": 3,
        "start": "20:00",
        "end": "22:00"
      },
      {
        "day": 6,
        "start": "20:00",
        "end": "22:00"
      }
    ],
    "capacity": 10
  },
  {
    "id": "1dd92270-4e1a-4c84-b0ae-cef57c38259e",
    "code": "LC-06",
    "name": "口语二班",
    "language": "英语口语",
    "level": "A1/A2",
    "schedule": [
      {
        "day": 2,
        "start": "20:00",
        "end": "22:00"
      },
      {
        "day": 4,
        "start": "20:00",
        "end": "22:00"
      }
    ],
    "capacity": 7
  },
  {
    "id": "1373c734-af28-4aa4-9c03-e4a39b1b0979",
    "code": "LC-07",
    "name": "口语三班",
    "language": "英语口语",
    "level": "A2/B1",
    "schedule": [
      {
        "day": 2,
        "start": "18:00",
        "end": "20:00"
      },
      {
        "day": 4,
        "start": "18:00",
        "end": "20:00"
      }
    ],
    "capacity": 10
  },
  {
    "id": "6d5deced-47df-4db4-a496-53e94ca8311b",
    "code": "LC-08",
    "name": "口语四班",
    "language": "英语口语",
    "level": "A2/B1",
    "schedule": [
      {
        "day": 5,
        "start": "20:00",
        "end": "22:00"
      },
      {
        "day": 7,
        "start": "20:00",
        "end": "22:00"
      }
    ],
    "capacity": 10
  },
  {
    "id": "15ba1392-c093-4dbc-9fd6-1a4c567eac16",
    "code": "LC-09",
    "name": "口语五班",
    "language": "英语口语",
    "level": "B1/B2",
    "schedule": [
      {
        "day": 1,
        "start": "20:00",
        "end": "22:00"
      },
      {
        "day": 4,
        "start": "20:00",
        "end": "22:00"
      },
      {
        "day": 5,
        "start": "18:00",
        "end": "20:00"
      }
    ],
    "capacity": 10
  },
  {
    "id": "0e7d4f90-5bd4-409d-9728-39fc9faf0e9e",
    "code": "LC-10",
    "name": "口语六班",
    "language": "英语口语",
    "level": "B1/B2",
    "schedule": [
      {
        "day": 3,
        "start": "20:00",
        "end": "22:00"
      },
      {
        "day": 6,
        "start": "20:00",
        "end": "22:00"
      }
    ],
    "capacity": 8
  },
  {
    "id": "35444b04-d778-48ed-a418-b7a1bb56d445",
    "code": "LC-11",
    "name": "口语七班",
    "language": "英语口语",
    "level": "B1/B2",
    "schedule": [
      {
        "day": 6,
        "start": "16:00",
        "end": "18:00"
      },
      {
        "day": 7,
        "start": "16:00",
        "end": "18:00"
      }
    ],
    "capacity": 10
  },
  {
    "id": "295b19d3-de1f-4be8-8899-23ea8f6d6f1a",
    "code": "LC-12",
    "name": "口语八班",
    "language": "英语口语",
    "level": "B2/B2+",
    "schedule": [
      {
        "day": 1,
        "start": "20:00",
        "end": "22:00"
      },
      {
        "day": 3,
        "start": "20:00",
        "end": "22:00"
      }
    ],
    "capacity": 10
  },
  {
    "id": "35ee7d6c-2f5e-4e5f-8964-171ee77d07fb",
    "code": "LC-13",
    "name": "口语九班",
    "language": "英语口语",
    "level": "B2/B2+",
    "schedule": [
      {
        "day": 1,
        "start": "20:00",
        "end": "22:00"
      },
      {
        "day": 3,
        "start": "20:00",
        "end": "22:00"
      },
      {
        "day": 5,
        "start": "20:00",
        "end": "22:00"
      }
    ],
    "capacity": 10
  },
  {
    "id": "486c15d1-11fd-4db2-8230-8f606962a90f",
    "code": "LC-14",
    "name": "口语十班",
    "language": "英语口语",
    "level": "B2/B2+",
    "schedule": [
      {
        "day": 3,
        "start": "18:00",
        "end": "20:00"
      },
      {
        "day": 5,
        "start": "18:00",
        "end": "20:00"
      }
    ],
    "capacity": 10
  },
  {
    "id": "31443490-f73f-42a4-80a6-ef1d2ab3ee8d",
    "code": "LC-15",
    "name": "德语一班",
    "language": "德语",
    "level": "A1.1",
    "schedule": [
      {
        "day": 1,
        "start": "20:00",
        "end": "22:00"
      },
      {
        "day": 3,
        "start": "20:00",
        "end": "22:00"
      },
      {
        "day": 5,
        "start": "20:00",
        "end": "22:00"
      }
    ],
    "capacity": 10
  },
  {
    "id": "72423287-0b6c-4f90-9111-c9c187545dc8",
    "code": "LC-16",
    "name": "德语二班",
    "language": "德语",
    "level": "A1.1",
    "schedule": [
      {
        "day": 2,
        "start": "20:00",
        "end": "22:00"
      },
      {
        "day": 4,
        "start": "20:00",
        "end": "22:00"
      }
    ],
    "capacity": 10
  },
  {
    "id": "784c63ac-aa1e-41a0-b40d-1d53f2d065bc",
    "code": "LC-17",
    "name": "法语一班",
    "language": "法语",
    "level": "A1.1",
    "schedule": [
      {
        "day": 1,
        "start": "20:00",
        "end": "22:00"
      },
      {
        "day": 5,
        "start": "20:00",
        "end": "22:00"
      }
    ],
    "capacity": 10
  },
  {
    "id": "2e932bb8-d1ce-4962-ac45-f497eb818956",
    "code": "LC-18",
    "name": "法语二班",
    "language": "法语",
    "level": "A1.1",
    "schedule": [
      {
        "day": 6,
        "start": "18:00",
        "end": "20:00"
      },
      {
        "day": 7,
        "start": "18:00",
        "end": "20:00"
      }
    ],
    "capacity": 10
  },
  {
    "id": "77c1ab6c-0e8a-4e2a-b914-d7867560c96a",
    "code": "LC-19",
    "name": "法语三班",
    "language": "法语",
    "level": "A1.2",
    "schedule": [
      {
        "day": 3,
        "start": "20:00",
        "end": "22:00"
      },
      {
        "day": 4,
        "start": "20:00",
        "end": "22:00"
      }
    ],
    "capacity": 10
  },
  {
    "id": "9ca67e2b-4c71-4466-a13b-c9358bd87ec3",
    "code": "LC-20",
    "name": "阿拉伯语一班",
    "language": "阿拉伯语",
    "level": "A1.1",
    "schedule": [
      {
        "day": 1,
        "start": "18:00",
        "end": "20:00"
      },
      {
        "day": 3,
        "start": "18:00",
        "end": "20:00"
      }
    ],
    "capacity": 10
  },
  {
    "id": "8145e27b-df81-4e23-b639-5caaeef80576",
    "code": "LC-21",
    "name": "西班牙语一班",
    "language": "西班牙语",
    "level": "A1.1",
    "schedule": [
      {
        "day": 1,
        "start": "18:00",
        "end": "20:00"
      },
      {
        "day": 2,
        "start": "18:00",
        "end": "20:00"
      }
    ],
    "capacity": 10
  },
  {
    "id": "6e7aeba1-d1e3-4311-bf43-64bb38ff1ffb",
    "code": "LC-22",
    "name": "西班牙语二班",
    "language": "西班牙语",
    "level": "A1.1",
    "schedule": [
      {
        "day": 2,
        "start": "20:00",
        "end": "22:00"
      },
      {
        "day": 7,
        "start": "20:00",
        "end": "22:00"
      }
    ],
    "capacity": 10
  },
  {
    "id": "7673ac20-30b7-4a3c-904d-1294739c2d42",
    "code": "LC-23",
    "name": "西班牙语三班",
    "language": "西班牙语",
    "level": "A1.1",
    "schedule": [
      {
        "day": 5,
        "start": "18:00",
        "end": "20:00"
      },
      {
        "day": 7,
        "start": "18:00",
        "end": "20:00"
      }
    ],
    "capacity": 10
  }
];
const officialMetadata = new Map(officialGroups.map(group => [group.id, group]));
let officialGroupImport;
function importOfficialGroups(db) {
  if (!officialGroupImport) {
    officialGroupImport = ensureOfficialGroups(db)
      .catch(error => { officialGroupImport = null; throw error; });
  }
  return officialGroupImport;
}

async function ensureOfficialGroups(db) {
  if (await db.prepare('SELECT 1 FROM site_imports WHERE name = ?').bind(importName).first()) return;
  const now = Date.now();
  const upsert = db.prepare(`INSERT INTO groups (id, creator, kind, language, level, schedule, capacity, created_at)
    VALUES (?, NULL, 'official', ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET language=excluded.language, level=excluded.level,
      schedule=excluded.schedule, capacity=excluded.capacity WHERE groups.kind='official'`);
  await db.batch([
    ...officialGroups.map((g, index) => upsert.bind(g.id, g.language, g.level, JSON.stringify(g.schedule), g.capacity, now-index)),
    db.prepare('INSERT INTO site_imports (name) VALUES (?) ON CONFLICT(name) DO NOTHING').bind(importName),
  ]);
}

const emptyGroupCancellation = 'cancel-empty-groups-2026-11-19';

async function cancelEmptyGroups(db) {
  if (await db.prepare('SELECT 1 FROM site_imports WHERE name = ?').bind(emptyGroupCancellation).first()) return;
  await db.batch([
    db.prepare(`
      UPDATE groups SET cancelled_at = ?
      WHERE (kind = 'student' OR id IN (SELECT value FROM json_each(?))) AND cancelled_at IS NULL
        AND NOT EXISTS (SELECT 1 FROM seats WHERE group_id = groups.id)
        AND NOT EXISTS (SELECT 1 FROM site_imports WHERE name = ?)
    `).bind(Date.now(), JSON.stringify([...officialMetadata.keys()]), emptyGroupCancellation),
    db.prepare('INSERT INTO site_imports (name) VALUES (?) ON CONFLICT(name) DO NOTHING').bind(emptyGroupCancellation),
  ]);
}
