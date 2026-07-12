window.LIMBO_CONTENT = {
  textFragments: {
    text_infidelity: {
      title: "измена",
      body: "измена"
    },
    text_relationship_crisis: {
      title: "кризис в отношениях",
      body: "кризис в отношениях"
    },
    text_gambling_addiction: {
      title: "игровая зависимость",
      body: "игровая зависимость"
    },
    text_depression: {
      title: "депрессия",
      body: "депрессия"
    }
  },

  scenes: {
    platform: {
      id: "platform",
      title: "Комната героя",
      subtitle: "Основная сцена",
      backgroundClass: "bg-apartment",
      photoBg: "#2d2924",
      objects: [
        {
          id: "wallet",
          name: "Кошелек",
          x: 112,
          y: 382,
          w: 122,
          h: 78,
          sprite: "sprite-wallet",
          color: "#9d6b44",
          modal: "wallet"
        },
        {
          id: "broken_piggy_bank",
          name: "Разбитая копилка",
          x: 398,
          y: 420,
          w: 136,
          h: 88,
          sprite: "sprite-piggy-bank",
          color: "#d48a93"
        },
        {
          id: "casino_chip",
          name: "Игорная фишка",
          x: 662,
          y: 414,
          w: 82,
          h: 82,
          sprite: "sprite-casino-chip",
          color: "#5fc7bd"
        },
        {
          id: "bed",
          name: "Кровать",
          x: 620,
          y: 238,
          w: 226,
          h: 126,
          sprite: "sprite-bed",
          color: "#6c667c",
          modal: "bed"
        }
      ]
    },

    car_dialogue: {
      id: "car_dialogue",
      title: "Диалог в машине",
      subtitle: "Комикс-сцена",
      backgroundClass: "bg-car-dialogue",
      photoBg: "#263139",
      comicBubbles: [
        {
          speaker: "Жена",
          text: "Виолетта? Кто она?",
          x: 74,
          y: 52,
          w: 302,
          h: 86,
          align: "left"
        },
        {
          speaker: "Муж",
          text: "Не сейчас. Я за рулем.",
          x: 548,
          y: 72,
          w: 314,
          h: 96,
          align: "right"
        },
        {
          speaker: "Жена",
          text: "У нас кризис, а ты снова врешь.",
          x: 96,
          y: 176,
          w: 330,
          h: 92,
          align: "left"
        },
        {
          speaker: "Муж",
          text: "Дома объясню. Пожалуйста.",
          x: 574,
          y: 210,
          w: 282,
          h: 78,
          align: "right"
        }
      ],
      objects: [
        {
          id: "car_argument",
          name: "Ссора в семье",
          x: 334,
          y: 318,
          w: 292,
          h: 142,
          sprite: "sprite-car-argument",
          image: "./assets/scene-car-argument.png",
          color: "#b85f5c",
          text: "text_relationship_crisis"
        }
      ]
    },

    affair_scene: {
      id: "affair_scene",
      title: "Виолетта",
      subtitle: "Сцена подозрения",
      backgroundClass: "bg-affair",
      photoBg: "#31243a",
      objects: [
        {
          id: "violetta_flirting",
          name: "Виолетта клеится",
          x: 326,
          y: 232,
          w: 310,
          h: 178,
          sprite: "sprite-flirt",
          image: "./assets/scene-violetta-flirting.png",
          color: "#d87394",
          collageCandidate: true,
          collageLabel: "Виолетта клеится к мужу"
        }
      ]
    },

    casino_scene: {
      id: "casino_scene",
      title: "Казино",
      subtitle: "Сцена зависимости",
      backgroundClass: "bg-casino",
      photoBg: "#1e332f",
      objects: [
        {
          id: "casino_ignored_violetta",
          name: "Игра важнее",
          x: 320,
          y: 232,
          w: 320,
          h: 178,
          sprite: "sprite-casino-scene",
          image: "./assets/scene-casino-ignored.png",
          color: "#d9a441",
          collageCandidate: true,
          collageLabel: "Муж увлечен игрой"
        }
      ]
    }
  },

  containers: {
    wallet: {
      title: "Кошелек",
      items: [
        {
          id: "violet_note",
          name: "Виолетта\n+7 900 123-45-67",
          w: 118,
          h: 82,
          sprite: "sprite-violet-note",
          color: "#efe2ca"
        },
        {
          id: "family_photo",
          name: "Семейное фото",
          w: 108,
          h: 78,
          sprite: "sprite-family-photo",
          color: "#6c9189"
        }
      ]
    },

    bed: {
      title: "Кровать",
      items: [
        {
          id: "depression_book",
          name: "Книга о депрессии",
          w: 116,
          h: 84,
          sprite: "sprite-book",
          color: "#7f6fb3",
          text: "text_depression"
        }
      ]
    }
  },

  photoRules: [
    {
      id: "car-dialogue-from-violetta-family",
      requires: ["violet_note", "family_photo"],
      unlocks: "car_dialogue",
      message: "Записка Виолетты рядом с семейным фото открыла воспоминание о ссоре в машине."
    },
    {
      id: "casino-from-violetta-chip",
      requires: ["violet_note", "casino_chip"],
      unlocks: "casino_scene",
      message: "Записка Виолетты и фишка сложились в сцену казино."
    },
    {
      id: "gambling-from-chip-piggy",
      requires: ["casino_chip", "broken_piggy_bank"],
      grantTexts: ["text_gambling_addiction"],
      message: "Фишка рядом с разбитой копилкой раскрыла игровую зависимость."
    },
    {
      id: "affair-from-violetta",
      requires: ["violet_note"],
      unlocks: "affair_scene",
      grantTexts: ["text_infidelity"],
      message: "Записка с номером Виолетты открыла версию про измену."
    }
  ],

  endingRules: [
    {
      id: "ending-affair",
      title: "Концовка: измена",
      textSlots: {
        secret: "text_infidelity",
        cause: "text_relationship_crisis"
      },
      photoContains: ["violetta_flirting"],
      body:
        "Муж действительно скрывал от жены связь с Виолеттой. Записка с номером стала доказательством, семейное фото напомнило о браке, который уже трещал из-за кризиса в отношениях. Во время поездки жена предъявила обвинение прямо на трассе, ссора отвлекла внимание мужа с дороги, и машина улетела в кювет."
    },
    {
      id: "ending-depression",
      title: "Концовка: депрессия",
      textSlots: {
        secret: "text_gambling_addiction",
        cause: "text_depression"
      },
      photoContains: ["casino_ignored_violetta"],
      body:
        "Коллаж раскрывает другую правду: муж скрывал не любовницу, а игровую зависимость. Виолетта была менеджером казино, в которой он даже не видел человека, потому что был поглощен игрой. Разбитая копилка показывает, куда уходили деньги, а книга под матрасом объясняет причину глубже: зависимость выросла из депрессии, которую он стыдился назвать жене."
    }
  ]
};
