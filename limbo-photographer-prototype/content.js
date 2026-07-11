window.LIMBO_CONTENT = {
  textFragments: {
    text_wallet: {
      title: "След в бумажнике",
      source: "бумажник",
      body: "я не выбросил старые вещи, потому что боялся забыть лицо"
    },
    text_letter: {
      title: "Незаконченное письмо",
      source: "письмо",
      body: "я ушел до того, как успел попросить прощения"
    },
    text_pendant: {
      title: "Гравировка",
      source: "медальон",
      body: "обещание осталось целым, даже когда все остальное распалось"
    },
    text_watch: {
      title: "Сломанное время",
      source: "часы",
      body: "последняя минута повторялась, пока я не решался ее назвать"
    },
    text_ticket: {
      title: "Билет",
      source: "билет",
      body: "я купил дорогу назад, но так и не сел в поезд"
    },
    text_family_photo: {
      title: "Семейный снимок",
      source: "фото из бумажника",
      body: "их улыбки были не доказательством счастья, а просьбой вернуться"
    },
    text_card: {
      title: "Старая карта",
      source: "карточка",
      body: "долг был маленьким, но стыд сделал его огромным"
    },
    text_receipt: {
      title: "Чек из кафе",
      source: "чек",
      body: "мы сидели напротив друг друга и говорили о чем угодно, кроме правды"
    },
    text_chair: {
      title: "Пустой стул",
      source: "комната воспоминания",
      body: "место осталось занятым, хотя человека уже не было"
    }
  },

  scenes: {
    platform: {
      id: "platform",
      title: "Зал ожидания",
      subtitle: "Основная сцена",
      backgroundClass: "bg-platform",
      photoBg: "#2f2a25",
      objects: [
        {
          id: "wallet",
          name: "Бумажник",
          x: 116,
          y: 394,
          w: 118,
          h: 76,
          sprite: "sprite-wallet",
          color: "#9d6b44",
          modal: "wallet",
          text: "text_wallet"
        },
        {
          id: "letter",
          name: "Письмо",
          x: 430,
          y: 416,
          w: 106,
          h: 70,
          sprite: "sprite-letter",
          color: "#e7dcc8",
          text: "text_letter"
        },
        {
          id: "pendant",
          name: "Медальон",
          x: 720,
          y: 346,
          w: 82,
          h: 86,
          sprite: "sprite-pendant",
          color: "#d9a441",
          text: "text_pendant"
        },
        {
          id: "broken_watch",
          name: "Часы",
          x: 286,
          y: 276,
          w: 78,
          h: 78,
          sprite: "sprite-watch",
          color: "#7db66c",
          text: "text_watch"
        },
        {
          id: "station_ticket",
          name: "Билет",
          x: 610,
          y: 460,
          w: 112,
          h: 58,
          sprite: "sprite-ticket",
          color: "#cfa863",
          text: "text_ticket"
        }
      ]
    },
    room: {
      id: "room",
      title: "Комната воспоминания",
      subtitle: "Малая сцена",
      backgroundClass: "bg-room",
      photoBg: "#3b2d29",
      objects: [
        {
          id: "empty_chair",
          name: "Пустой стул",
          x: 430,
          y: 352,
          w: 118,
          h: 128,
          sprite: "sprite-chair",
          color: "#8b6651",
          text: "text_chair"
        }
      ]
    },
    river: {
      id: "river",
      title: "Берег",
      subtitle: "Малая сцена",
      backgroundClass: "bg-river",
      photoBg: "#1f3834",
      objects: []
    }
  },

  containers: {
    wallet: {
      title: "Бумажник",
      items: [
        {
          id: "family_photo",
          name: "Семейное фото",
          w: 104,
          h: 74,
          sprite: "sprite-family-photo",
          color: "#6c9189",
          text: "text_family_photo"
        },
        {
          id: "bank_card",
          name: "Старая карта",
          w: 102,
          h: 62,
          sprite: "sprite-card",
          color: "#7db66c",
          text: "text_card"
        },
        {
          id: "cafe_receipt",
          name: "Чек",
          w: 78,
          h: 110,
          sprite: "sprite-receipt",
          color: "#eee4d1",
          text: "text_receipt"
        }
      ]
    }
  },

  photoRules: [
    {
      id: "room-from-wallet-letter",
      requires: ["wallet", "letter"],
      unlocks: "room",
      message: "Кадр с бумажником и письмом вытянул комнату воспоминания из тумана."
    },
    {
      id: "river-from-family-pendant",
      requires: ["family_photo", "pendant"],
      unlocks: "river",
      message: "Семейное фото рядом с медальоном открыло берег."
    }
  ],

  endingRules: [
    {
      id: "reconciliation",
      title: "Концовка: примирение",
      textSlots: {
        memory: "text_letter",
        reason: "text_family_photo"
      },
      photoContains: ["family_photo", "pendant"],
      body:
        "История складывается в признание: герой боялся не смерти, а невысказанного прощения. Душа уходит спокойно."
    },
    {
      id: "return-ticket",
      title: "Концовка: отложенный отъезд",
      textSlots: {
        memory: "text_receipt",
        reason: "text_ticket"
      },
      photoContains: ["wallet", "station_ticket"],
      body:
        "Коллаж фиксирует бегство вместо разговора. Душа не исчезает, но впервые понимает, куда должна вернуться."
    }
  ]
};
