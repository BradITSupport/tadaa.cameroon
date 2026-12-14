export type Article = {
  slug: string;
  tag: string;
  emoji: string;
  bg: string;
  title: string;
  excerpt: string;
  date: string;
  read: string;
  intro: string[];
  sections: { h2: string; paragraphs: string[]; tips?: string[] }[];
  outro: string[];
};

export const ARTICLES: Article[] = [
  {
    slug: "marches-du-coin",
    tag: "Bons plans",
    emoji: "🧺",
    bg: "linear-gradient(135deg,#F7DC9A,#F4A261)",
    title: "5 marchés du coin où dénicher des trésors",
    excerpt: "Du marché artisanal du dimanche à la ruelle des fripiers : notre guide pour acheter local sans se tromper.",
    date: "12 déc. 2026",
    read: "4 min",
    intro: [
      "Acheter local, ce n'est pas seulement faire vivre l'économie du quartier : c'est aussi dénicher des pièces uniques, négocier avec le sourire et repartir avec une histoire. Voici les cinq marchés que nos artisans et anciens vous conseillent.",
    ],
    sections: [
      {
        h2: "Le marché artisanal du dimanche",
        paragraphs: [
          "Installé sur la place centrale dès 7h, il rassemble céramistes, tisserands et ébénistes. C'est le rendez-vous des collectionneurs : venez tôt pour les pièces les plus belles, et restez pour les démonstrations en direct.",
        ],
        tips: ["Arrivez avant 9h pour les meilleures pièces", "Négociez gentiment : un sourire fait baisser le prix"],
      },
      {
        h2: "La ruelle des fripiers",
        paragraphs: [
          "Derrière la boulangerie du coin, une ruelle entière de friperie triée. On y trouve des robes de cérémonie, des sacs en pagne authentique et des trouvailles vintage à moins de 2 000 FCFA.",
        ],
      },
      {
        h2: "Le comptoir des producteurs",
        paragraphs: [
          "Fruits, légumes et tubercules directement des fermes de la périphérie. Les prix y sont fixes mais toujours justes, et la qualité se remarque au premier coup d'œil : pas de chemin entre le champ et l'assiette.",
        ],
        tips: ["Demandez les arrivages du jour : ils changent chaque matin"],
      },
      {
        h2: "Les étals du port",
        paragraphs: [
          "Poissons frais, crustacés et épices venues de tout le littoral. Le marchandage est une art ici : commencez à moitié du prix affiché et montrez-vous joueur.",
        ],
      },
      {
        h2: "La halle des créateurs",
        paragraphs: [
          "Bijoux, maroquinerie et accessoires pensés par les jeunes du quartier. Chaque pièce est numérotée : si vous la portez, elle vous ressemble.",
        ],
      },
    ],
    outro: [
      "La règle d'or : achetez ce que vous aimez vraiment. Un objet choisi avec le cœur dure dix ans, une bonne affaire forcée finit au placard.",
    ],
  },
  {
    slug: "ndole-parfait",
    tag: "Recettes",
    emoji: "🍲",
    bg: "linear-gradient(135deg,#FBE3EA,#E76F51)",
    title: "Le ndolé parfait : les erreurs à éviter",
    excerpt: "Feuilles trop cuites, arachides brûlées, proportions fausses : les secrets des cuisinières du quartier.",
    date: "5 déc. 2026",
    read: "6 min",
    intro: [
      "Le ndolé est le plat qui réunit tout le Cameroun autour de la même marmite. Mais entre la version de la maison et celle du maquis du coin, il y a parfois un océan de différence. On a demandé aux cuisinières du marché ce qui fait un ndolé mémorable.",
    ],
    sections: [
      {
        h2: "La feuille : ni trop cuite, ni trop crue",
        paragraphs: [
          "L'erreur la plus fréquente : laisser bouillir les feuilles de ndolé trop longtemps. Elles doivent fondre en purée fine mais garder leur vert intense. Comptez 45 minutes à feu doux, en remuant souvent.",
        ],
        tips: ["Goûtez à mi-cuisson : la feuille doit être fondante, jamais gluante"],
      },
      {
        h2: "Les arachides : torréfier juste",
        paragraphs: [
          "Des arachides brûlées donnent un ndolé amer et âpre. Torréfiez-les à feu moyen jusqu'à ce qu'elles soient dorées, pas noires, puis mixez-les très finement avec un peu d'eau pour éviter les grumeaux.",
        ],
      },
      {
        h2: "Les proportions qui tiennent",
        paragraphs: [
          "Pour 4 personnes : 1 botte de feuilles de ndolé, 250 g d'arachides, 500 g de viande ou poisson fumé, 2 gousses d'ail, un oignon et un bouillon carré. La sauce doit napper la cuillère sans couler.",
        ],
      },
      {
        h2: "Le secret que personne n'écrit",
        paragraphs: [
          "Un filet d'huile de palme rouge ajouté à la toute fin, jamais au début. Il fixe la couleur émeraude et le goût de noisette qui signe un grand ndolé.",
        ],
      },
    ],
    outro: [
      "Servez-le avec du miondo ou du bâton de manioc, un quartier de piment pour les courageux, et beaucoup de joie. Le meilleur ndolé est toujours celui partagé.",
    ],
  },
  {
    slug: "tournoi-foot-rejoindre",
    tag: "Vie de quartier",
    emoji: "⚽",
    bg: "linear-gradient(135deg,#DCEAF7,#8FB8DE)",
    title: "Tournoi de foot : comment rejoindre une équipe",
    excerpt: "Recrutement ouvert tous les dimanches à 16h. Voici comment s'inscrire et ce qu'il faut apporter.",
    date: "28 nov. 2026",
    read: "3 min",
    intro: [
      "Chaque dimanche après-midi, le terrain du stade municipal se transforme en forge de vocations. Que vous soyez gardien, meneur de jeu ou simple remplaçant passionné, il y a une place pour vous.",
    ],
    sections: [
      {
        h2: "Quand et où",
        paragraphs: [
          "Recrutement et matchs amicaux tous les dimanches de 16h à 19h, au terrain synthétique du stade municipal. Venez une demi-heure avant pour vous présenter aux capitaines.",
        ],
      },
      {
        h2: "Ce qu'il faut apporter",
        paragraphs: [
          "Une paire de crampons ou de bonnes baskets, une bouteille d'eau, et surtout l'envie de jouer pour le quartier. Les tenues sont fournies pour les nouveaux.",
        ],
        tips: ["Pensez à un maillot de rechange si vous suivez de près", "Les spectateurs sont les bienvenus : l'ambiance fait le match"],
      },
      {
        h2: "Les règles d'or",
        paragraphs: [
          "Respect mutuel, arbitrage bénévole, et un prix pour le vainqueur : un/kg de poulet braisé offert par les commerçants du coin. Ici, on joue pour le plaisir, pas pour l'argent.",
        ],
      },
    ],
    outro: [
      "Pas besoin d'être un crack : les équipes cherchent surtout des joueurs fiables et sympas. Le reste s'apprend sur le terrain, ballon au pied.",
    ],
  },
];

export function getArticle(slug: string): Article | undefined {
  return ARTICLES.find((a) => a.slug === slug);
}
