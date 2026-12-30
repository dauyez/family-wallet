"""Создаёт вымышленные выписки в вёрстке, похожей на банковскую. Реальных данных здесь нет."""
import os
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas
import openpyxl
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fixtures')
pdfmetrics.registerFont(TTFont('D', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'))

def money(v, cur=' ₸', plus=True):
    s = f'{abs(v):,.2f}'.replace(',', ' ').replace('.', ',')
    return ('- ' if v < 0 else '+ ' if plus else '') + s + cur

def kaspi(name, frm, to, start, rows):
    c = canvas.Canvas(os.path.join(OUT, name)); c.setFont('D', 9); y = 800
    for l in ['АО «Kaspi Bank», БИК CASPKZKA, www.kaspi.kz', 'ВЫПИСКА', f'по Kaspi Gold за период с {frm} по {to}', 'Тестов Тест', 'Номер карты: *1234', 'Номер счета: KZ11722C000012345678', 'Валюта счета: тенге',
              f'Доступно на {frm}: {money(start)}', f'Доступно на {to}: {money(start + sum(r[1] for r in rows))}']:
        c.drawString(40, y, l); y -= 14
    y -= 10
    for x, t in ((40, 'Дата'), (110, 'Сумма'), (230, 'Операция'), (330, 'Детали')): c.drawString(x, y, t)
    for d, a, k, t in rows:
        y -= 18
        if y < 60: c.showPage(); c.setFont('D', 9); y = 800
        c.drawString(40, y, d); c.drawString(110, y, money(a)); c.drawString(230, y, k); c.drawString(330, y, t)
        if 'WOLT' in t: y -= 11; c.drawString(330, y, '- Сумма заблокирована. Банк ожидает подтверждения')
    c.save()

def halyk(name, frm, to, start, rows):
    c = canvas.Canvas(os.path.join(OUT, name), pagesize=(842, 595)); c.setFont('D', 8); y = 560
    total = start + sum(r[1] for r in rows)
    for l in ['АО «Народный Банк Казахстана»  БИК HSBKKZKX', f'Выписка по счету за период с {frm} по {to}', 'ИИК: KZ226010000098765432   Валюта: KZT', f'Входящий остаток: {money(start, "", False)}', f'Исходящий остаток: {money(total, "", False)}']:
        c.drawString(30, y, l); y -= 13
    y -= 8
    H = [(30, 'Дата', 'проведения', 'операции'), (100, 'Дата', 'обработки', 'операции'), (170, 'Описание', 'операции', ''), (390, 'Сумма', 'операции', ''), (460, 'Валюта', 'операции', ''), (520, 'Приход в', 'валюте счета', ''), (600, 'Расход в', 'валюте счета', ''), (680, 'Комиссия', '', ''), (740, '№ карточки/', 'счета', '')]
    for x, a, b, d in H: c.drawString(x, y, a); c.drawString(x, y - 10, b); c.drawString(x, y - 20, d)
    y -= 48
    for d, a, t in rows:
        t = t.split('/')
        c.drawString(170, y + 5, t[0]); c.drawString(170, y - 5, t[1] if len(t) > 1 else '')
        c.drawString(30, y, d); c.drawString(100, y, d); c.drawString(390, y, money(a, '', False)); c.drawString(460, y, 'KZT')
        c.drawString(520, y, money(max(a, 0), '', False)); c.drawString(600, y, money(min(a, 0), '', False).replace('- ', '-')); c.drawString(680, y, '0,00'); c.drawString(740, y, '440563******7777')
        y -= 34
    c.save()

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    k = [('20.12.26', -12500, 'Покупка', 'MAGNUM CASH&CARRY'), ('19.12.26', -50000, 'Перевод', 'На карту другого банка'), ('18.12.26', -1500, 'Покупка', 'YANDEX.GO'), ('18.12.26', -1500, 'Покупка', 'YANDEX.GO'),
         ('17.12.26', 20000, 'Пополнение', 'Айбек К.'), ('15.12.26', -4300.5, 'Покупка', 'WOLT'), ('14.12.26', -30000, 'Снятие', 'Банкомат Kaspi'), ('12.12.26', -7000, 'Перевод', 'Марат С.'), ('11.12.26', -2100, 'Покупка', 'ИП ЗЕЛЕНЫЙ УГОЛ'),
         ('10.12.26', 100000, 'Пополнение', 'С карты другого банка')]
    kaspi('kaspi_dec.pdf', '10.12.26', '20.12.26', 40000, k)
    more = [('22.12.26', -3200, 'Покупка', 'WOLT'), ('21.12.26', -900, 'Покупка', 'YANDEX.GO')]
    start = 40000 + sum(r[1] for r in k if r[0] < '15.12.26')
    kaspi('kaspi_overlap.pdf', '15.12.26', '22.12.26', start, more + [r for r in k if r[0] >= '15.12.26'])
    halyk('halyk_dec.pdf', '01.12.2026', '20.12.2026', 5000, [('01.12.2026', 450000, 'Зачисление заработной/платы ТОО Ромашка'), ('10.12.2026', -100000, 'Перевод на карту/другого банка'), ('16.12.2026', -18000, 'Оплата услуг/ALSECO'), ('20.12.2026', 50000, 'Поступление перевода/с карты другого банка')])
    wb = openpyxl.Workbook(); ws = wb.active; ws.append(['Freedom Bank']); ws.append(['Дата', 'Сумма', 'Валюта', 'Операция', 'Детали'])
    import datetime as dt
    for r in [(dt.datetime(2026, 12, 5), -8900.9, 'KZT', 'Покупка', 'AIRBA FRESH'), ('13.12.2026', 6500, 'KZT', 'Возврат', 'AIRBA FRESH'), ('14.12.2026', -25, 'USD', 'Покупка', 'OPENAI')]: ws.append(r)
    wb.save(os.path.join(OUT, 'freedom.xlsx'))
    open(os.path.join(OUT, 'other.csv'), 'w', encoding='cp1251').write('Дата;Описание;Дебет;Кредит;Остаток\n03.12.2026;"Оплата; аптека";4 000,00;;96 000,00\n04.12.2026;Перевод от Маши;;1 000,00;97 000,00\n')
