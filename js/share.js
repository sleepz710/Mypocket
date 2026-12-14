// iOS 上弹系统分享面板，可以存到「文件」或 iCloud；不支持分享文件的浏览器直接下载。
// 返回 false 表示用户在分享面板里取消了。
export async function shareFile(file) {
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
    } catch (error) {
      if (error.name === 'AbortError') return false;
      throw error;
    }
    return true;
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  return true;
}
