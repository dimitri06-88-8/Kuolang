# 🕊️ Kuolang 1.0

**Язык программирования высокого полёта.** Пиши по-русски и управляй голубем Гошей. В «Голубь Studio» код, рисунок и консоль видны одновременно. Первый урок займёт пару строк.

```text
курлык main() {
    небо("ночь")
    повтори (3) {
        взмах()
        куоленг("Курлык!")
    }
}
```

Замени три на пять и нажми **Запустить**. Гоша взмахнёт пять раз. Вкладка **Уроки** предлагает шесть заданий с проверкой, а в **Примерах** есть десять готовых программ.

## Старт

- **Браузер.** Скачай проект через **Code → Download ZIP**, распакуй его и открой [dist/index.html](dist/index.html). Оставь JS и CSS рядом с HTML. Можно запустить локальный сервер командой `python3 -m http.server 8000 --bind 127.0.0.1 --directory dist` и перейти на [localhost:8000](http://localhost:8000/).
- **Терминал.** Нужен Node.js 20 или новее. Из корня репозитория выполни `node bin/kuolang.cjs examples/main.golub`. Зависимостей нет.
- **VS Code.** Скачай [kuolang-1.0.0.vsix](releases/kuolang-1.0.0.vsix) через **Download raw file**. В панели Extensions выбери **Install from VSIX…**, открой проверенный проект и файл `.golub`. Команда **Kuolang: Запустить программу** выводит результат в Output. Введи `main` и выбери сниппет. Для анимации открой браузерную студию.

## Что попробовать

| Программа | Эксперимент |
| --- | --- |
| [Первый полёт](examples/main.golub) | Переименуй голубя |
| [Прогулка](examples/walk.golub) | Поменяй шаг и время суток |
| [Прогноз](examples/weather.golub) | Увеличь скорость ветра до 12 |
| [Обратный отсчёт](examples/count.golub) | Запусти цикл с десяти |
| [Факториал](examples/factorial.golub) | Вычисли 6! с помощью рекурсии |
| [Ввод](examples/input.golub) | Введи имя и получи случайное число зёрен |
| [Стая](examples/flock.golub) | Создай свой класс с полями и методами |
| [Падающая звезда](examples/drawing.golub) | Измени скорость анимации |
| [Управление](examples/keys.golub) | Нажми ↑ дважды и посмотри на счётчик |
| [Маршрут](examples/route.golub) | Измени функцию в [flight.golub](examples/flight.golub) |

## Инструменты

После локальной установки командой `npm link` из корня проекта доступны три команды. Для запуска без установки подставь вместо имени команды `node bin/имя.cjs`. КЛЮВ запускается как `kluv`.

```sh
kuolang check examples/main.golub
kuolang run examples/main.golub --actions
kluv examples/route.golub -o route.klub
kuolang disasm route.klub
kuolang run route.klub
kuolang run examples/keys.golub --key ArrowUp --key ArrowLeft --actions
```

**KORM** работает локально. Из каталога программы попробуй `korm install math graphics text`. Команда кладёт редактируемые копии встроенных пакетов в папку `korm/`. Свои модули можно установить из файла командой `korm install ./flight.golub`. Для просмотра используй `korm catalog` и `korm list`, для удаления установленной копии — `korm remove flight`.

## Документация

- [Справочник языка 1.0](docs/language.md)
- [Проекты, сцена и виртуальная машина](docs/studio.md)
- [Что изменилось с 0.1](CHANGELOG.md)

Для проверки выполни `npm test`. Расширение собирается командой `python3 tools/vsix.py` из исходников в [vscode](vscode) и того же [компилятора](dist/kuolang.js), что использует студия.
