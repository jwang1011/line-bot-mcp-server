#!/usr/bin/env node

import { readFileSync, writeFileSync } from 'fs';


const TOOL_DEFINITIONS = [
  {
    name: 'push_text_message',
    description: 'Push a simple text message to a user via LINE.',
    inputs: [
      { name: 'user_id', type: 'string?', description: 'The user ID to receive a message. Defaults to DESTINATION_USER_ID. Either `user_id` or `DESTINATION_USER_ID` must be set.', required: false },
      { name: 'message.text', type: 'string', description: 'The plain text content to send to the user.', required: true }
    ]
  },
  {
    name: 'push_flex_message',
    description: 'Push a highly customizable flex message to a user via LINE.',
    inputs: [
      { name: 'user_id', type: 'string?', description: 'The user ID to receive a message. Defaults to DESTINATION_USER_ID. Either `user_id` or `DESTINATION_USER_ID` must be set.', required: false },
      { name: 'message.altText', type: 'string', description: 'Alternative text shown when flex message cannot be displayed.', required: true },
      { name: 'message.content', type: 'any', description: 'The content of the flex message. This is a JSON object that defines the layout and components of the message.', required: true },
      { name: 'message.contents.type', type: 'enum', description: "Type of the container. 'bubble' for single container, 'carousel' for multiple swipeable bubbles.", required: true }
    ]
  },
  {
    name: 'broadcast_text_message',
    description: 'Broadcast a simple text message via LINE to all users who have followed your LINE Official Account.',
    inputs: [
      { name: 'message.text', type: 'string', description: 'The plain text content to send to the users.', required: true }
    ]
  },
  {
    name: 'broadcast_flex_message',
    description: 'Broadcast a highly customizable flex message via LINE to all users who have added your LINE Official Account.',
    inputs: [
      { name: 'message.altText', type: 'string', description: 'Alternative text shown when flex message cannot be displayed.', required: true },
      { name: 'message.content', type: 'any', description: 'The content of the flex message. This is a JSON object that defines the layout and components of the message.', required: true },
      { name: 'message.contents.type', type: 'enum', description: "Type of the container. 'bubble' for single container, 'carousel' for multiple swipeable bubbles.", required: true }
    ]
  },
  {
    name: 'get_profile',
    description: 'Get detailed profile information of a LINE user including display name, profile picture URL, status message and language.',
    inputs: [
      { name: 'user_id', type: 'string?', description: 'The ID of the user whose profile you want to retrieve. Defaults to DESTINATION_USER_ID.', required: false }
    ]
  },
  {
    name: 'get_message_quota',
    description: 'Get the message quota and consumption of the LINE Official Account. This shows the monthly message limit and current usage.',
    inputs: []
  },
  {
    name: 'get_rich_menu_list',
    description: 'Get the list of rich menus associated with your LINE Official Account.',
    inputs: []
  },
  {
    name: 'delete_rich_menu',
    description: 'Delete a rich menu from your LINE Official Account.',
    inputs: [
      { name: 'richMenuId', type: 'string', description: 'The ID of the rich menu to delete.', required: true }
    ]
  },
  {
    name: 'set_rich_menu_default',
    description: 'Set a rich menu as the default rich menu.',
    inputs: [
      { name: 'richMenuId', type: 'string', description: 'The ID of the rich menu to set as default.', required: true }
    ]
  },
  {
    name: 'cancel_rich_menu_default',
    description: 'Cancel the default rich menu.',
    inputs: []
  }
];

const JAPANESE_TRANSLATIONS = {
  'push_text_message': {
    description: 'LINEでユーザーにシンプルなテキストメッセージを送信する。',
    inputs: {
      'user_id': 'メッセージ受信者のユーザーID。デフォルトはDESTINATION_USER_ID。`user_id`または`DESTINATION_USER_ID`のどちらか一方は必ず設定する必要があります。',
      'message.text': 'ユーザーに送信するテキスト。'
    }
  },
  'push_flex_message': {
    description: 'LINEでユーザーに高度にカスタマイズ可能なフレックスメッセージを送信する。',
    inputs: {
      'user_id': 'メッセージ受信者のユーザーID。デフォルトはDESTINATION_USER_ID。`user_id`または`DESTINATION_USER_ID`のどちらか一方は必ず設定する必要があります。',
      'message.altText': 'フレックスメッセージが表示できない場合に表示される代替テキスト。',
      'message.content': 'フレックスメッセージの内容。メッセージのレイアウトとコンポーネントを定義するJSONオブジェクト。',
      'message.contents.type': "コンテナのタイプ。'bubble'は単一コンテナ、'carousel'は複数のスワイプ可能なバブルを示す。"
    }
  },
  'broadcast_text_message': {
    description: 'LINE公式アカウントと友だちになっているすべてのユーザーに、LINEでシンプルなテキストメッセージを送信する。',
    inputs: {
      'message.text': 'ユーザーに送信するテキスト。'
    }
  },
  'broadcast_flex_message': {
    description: 'LINE公式アカウントと友だちになっているすべてのユーザーに、LINEで高度にカスタマイズ可能なフレックスメッセージを送信する。',
    inputs: {
      'message.altText': 'フレックスメッセージが表示できない場合に表示される代替テキスト。',
      'message.content': 'フレックスメッセージの内容。メッセージのレイアウトとコンポーネントを定義するJSONオブジェクト。',
      'message.contents.type': "コンテナのタイプ。'bubble'は単一コンテナ、'carousel'は複数のスワイプ可能なバブルを示す。"
    }
  },
  'get_profile': {
    description: 'LINEユーザーの詳細なプロフィール情報を取得する。表示名、プロフィール画像URL、ステータスメッセージ、言語を取得できる。',
    inputs: {
      'user_id': 'プロフィールを取得したいユーザーのユーザーID。デフォルトはDESTINATION_USER_ID。`user_id`または`DESTINATION_USER_ID`のどちらか一方は必ず設定する必要があります。'
    }
  },
  'get_message_quota': {
    description: 'LINE公式アカウントのメッセージ容量と消費量を取得します。月間メッセージ制限と現在の使用量が表示されます。',
    inputs: {}
  },
  'get_rich_menu_list': {
    description: 'LINE公式アカウントに登録されているリッチメニューの一覧を取得する。',
    inputs: {}
  },
  'delete_rich_menu': {
    description: 'LINE公式アカウントからリッチメニューを削除する。',
    inputs: {
      'richMenuId': '削除するリッチメニューのID。'
    }
  },
  'set_rich_menu_default': {
    description: 'リッチメニューをデフォルトとして設定する。',
    inputs: {
      'richMenuId': 'デフォルトとして設定するリッチメニューのID。'
    }
  },
  'cancel_rich_menu_default': {
    description: 'デフォルトのリッチメニューを解除する。',
    inputs: {}
  }
};

function generateEnglishToolSection(tools) {
  let section = '## Tools\n\n';
  
  tools.forEach((tool, index) => {
    section += `${index + 1}. **${tool.name}**\n`;
    section += `   - ${tool.description}\n`;
    
    if (tool.inputs.length > 0) {
      section += `   - **Inputs:**\n`;
      tool.inputs.forEach(input => {
        section += `     - \`${input.name}\` (${input.type}): ${input.description}\n`;
      });
    } else {
      section += `   - **Inputs:**\n     - None\n`;
    }
  });
  
  return section;
}

function generateJapaneseToolSection(tools, translations) {
  let section = '## Tools\n\n';
  
  tools.forEach((tool, index) => {
    section += `${index + 1}. **${tool.name}**\n`;
    
    const translation = translations[tool.name];
    const description = translation?.description || tool.description;
    section += `   - ${description}\n`;
    
    if (tool.inputs.length > 0) {
      section += `   - **入力:**\n`;
      tool.inputs.forEach(input => {
        const inputDesc = translation?.inputs[input.name] || input.description;
        section += `     - \`${input.name}\` (${input.type}): ${inputDesc}\n`;
      });
    } else {
      section += `   - **入力:**\n     - なし\n`;
    }
  });
  
  return section;
}

function updateReadmeFile(filePath, newToolSection) {
  const content = readFileSync(filePath, 'utf-8');
  
  const toolsSectionRegex = /## Tools\s*\n([\s\S]*?)(?=\n## |\n# |$)/;
  const match = content.match(toolsSectionRegex);
  
  if (match) {
    const updatedContent = content.replace(toolsSectionRegex, newToolSection);
    writeFileSync(filePath, updatedContent);
  } else {
    console.error(`Could not find Tools section in ${filePath}`);
  }
}

function main() {
  const englishSection = generateEnglishToolSection(TOOL_DEFINITIONS);
  const japaneseSection = generateJapaneseToolSection(TOOL_DEFINITIONS, JAPANESE_TRANSLATIONS);
  
  updateReadmeFile('README.md', englishSection);
  updateReadmeFile('README.ja.md', japaneseSection);
  
  console.log('Successfully updated README.md and README.ja.md with tool descriptions');
}

main();
