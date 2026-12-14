// 入口。项目初始化时只放了一个占位页面，用来确认部署和「添加到主屏幕」能走通。
// 正式开发从这里开始，按 docs/SPEC.md 的「开发顺序」来。

document.querySelector('#app').innerHTML = `
  <h1 class="large-title">MyPocket</h1>
  <p style="padding: 0 4px; color: var(--label-2)">项目已初始化，界面开发中。</p>
`;
