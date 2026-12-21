# Задача 02. Дизайн-система

## Промпт для нового чата
```
Прочитай CLAUDE.md и docs/tasks/02-design-system.md. Выполни только эту задачу.
```

Спецификация: docs/spec/design.md

## Что сделать
1. Цвета, шрифт, скругления, тени — в конфиг Tailwind / globals.css как токены.
2. Настроить компоненты shadcn: Button, Input, Card, Accordion, Sheet, Dialog, Select.
3. Создать временную страницу /styleguide со всеми компонентами.
4. Скриншот через MCP playwright (375px и 1440px), показать пользователю.
5. Дать пользователю 2–3 варианта цвета primary на выбор, если он захочет.

## Критерии готовности
- npm run lint и npm run build без ошибок (кроме задачи 00, если проекта ещё нет)
- Задача отмечена в docs/tasks/README.md

## Следующая задача
docs/tasks/03-layout.md
