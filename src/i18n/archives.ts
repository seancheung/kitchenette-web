export const archiveText = {
  en: {
    title: "Import and export",
    exportHint: "Download all recipes as a ZIP containing recipe JSON, photos and videos.",
    exportButton: "Export all recipes",
    importHint:
      "Choose a Kitchenette ZIP. Each import adds a new copy of every recipe in the file.",
    importButton: "Import ZIP",
    importing: "Importing recipes…",
    result: (added: number) => `Imported ${added} ${added === 1 ? "recipe" : "recipes"}.`,
    invalid: "This ZIP could not be read. Choose a complete Kitchenette export and try again.",
    tooLarge: "This archive exceeds the import size limit.",
    failed: "Import failed. Check your connection to the server and try again.",
  },
  "zh-CN": {
    title: "导入与导出",
    exportHint: "将全部食谱打包为 ZIP，内含食谱 JSON、照片和视频。",
    exportButton: "导出全部食谱",
    importHint: "选择小灶导出的 ZIP 文件。每次导入都会新增食谱，重复导入会保留多个副本。",
    importButton: "导入 ZIP",
    importing: "正在导入食谱…",
    result: (added: number) => `已导入 ${added} 份食谱。`,
    invalid: "无法读取这个 ZIP 文件，请选择完整的小灶导出包后重试。",
    tooLarge: "这个压缩包超出了导入大小限制。",
    failed: "导入失败，请检查服务连接后重试。",
  },
};
