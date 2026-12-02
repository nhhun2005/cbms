"""Build the approved synthetic dataset only; this script never connects to a database."""

import argparse
import json
from datetime import datetime, timedelta, timezone
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path
from uuid import NAMESPACE_URL, uuid5


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--tax-rate', required=True, type=Decimal)
    args = parser.parse_args()
    assert Decimal('0') <= args.tax_rate <= Decimal('1')
    root = Path(__file__).resolve().parents[2]
    output = root / 'docs/demo-data-manifest.json'
    if output.exists():
        raise SystemExit('Manifest exists. Review it; generation does not overwrite an applied dataset.')
    labels = json.loads((Path(__file__).with_name('labels.json')).read_text())
    report = json.loads((root / 'docs/rbac-permission-application.json').read_text())
    roles = {r['name']: r['id'] for r in report['created_roles'] + report['baseline']['roles']}
    now = datetime.now(timezone.utc).replace(microsecond=0)
    uid = lambda key: str(uuid5(NAMESPACE_URL, 'cbms-approved-demo-2026-11-19/' + key))
    ts = lambda value: value.isoformat()
    money = lambda value: float(Decimal(str(value)).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP))
    tables = {name: [] for name in (
        'users', 'user_roles', 'customer_information', 'customer_addresses', 'suppliers',
        'materials', 'orders', 'curtains', 'order_assignments', 'stock_movements', 'invoice_requests', 'invoices'
    )}
    employee_roles = {}
    for i, item in enumerate(labels['employees']):
        user_id = uid(f'employee/{i}')
        tables['users'].append(dict(id=user_id, name=item['name'], phone=f'09000001{i+1:02d}', status='WORKING'))
        tables['user_roles'].append(dict(user_id=user_id, role_id=roles[item['role']]))
        employee_roles[user_id] = item['role']
    for i, item in enumerate(labels['customers']):
        customer_id = uid(f'customer/{i}')
        tables['customer_information'].append(dict(id=customer_id, name=item['name'], gender=item['gender'],
                                                  address=item['address'], phone=f'09100002{i+1:02d}'))
        tables['customer_addresses'].append(dict(id=uid(f'address/{i}'), customer_id=customer_id, type='RESIDENTIAL',
                                                address=item['address'], latitude=None, longitude=None, is_active=True))
    for i in range(2):
        tables['customer_addresses'].append(dict(id=uid(f'office/{i}'), customer_id=uid(f'customer/{i}'), type='OFFICE',
                                                address=f'DEMO Văn phòng {i+1}, khu thương mại giả lập, Cần Thơ',
                                                latitude=None, longitude=None, is_active=True))
    for i, item in enumerate(labels['suppliers']):
        tables['suppliers'].append(dict(id=uid(f'supplier/{i}'), **item))
    initial = [200, 240, 180, 160, 100, 120, 50, 60]
    for i, item in enumerate(labels['materials']):
        material_id = uid(f'material/{i}')
        tables['materials'].append(dict(id=material_id, **item, quantity=initial[i], image_url=None, updated_at=ts(now)))
        supplier_index = 0 if i < 4 else 2 if i < 6 else 1
        tables['stock_movements'].append(dict(id=uid(f'in/{i}'), material_id=material_id,
                                             supplier_id=uid(f'supplier/{supplier_index}'), order_id=None,
                                             type='IN', quantity=initial[i], created_at=ts(now-timedelta(days=89))))
    scenarios = []
    statuses = ['ORDERED', 'SEWING', 'SEWN', 'INSTALLING', 'COMPLETED', 'CANCELED']
    for status_index, status in enumerate(statuses):
        for variant in range(3):
            i = status_index*3 + variant
            age = {'ORDERED': 1+variant, 'SEWING': 5+variant, 'SEWN': 10+variant,
                   'INSTALLING': 14+variant, 'COMPLETED': [75,45,15][variant], 'CANCELED': 20+variant}[status]
            created = now - timedelta(days=age)
            order_id = uid(f'order/{i}')
            customer = i % 10
            address_id = uid(f'office/{customer}') if i in (10,11) else uid(f'address/{customer}')
            tables['orders'].append(dict(id=order_id, customer_id=uid(f'customer/{customer}'),
                                         customer_address_id=address_id, status=status, created_at=ts(created)))
            for curtain in range(2):
                tables['curtains'].append(dict(id=uid(f'curtain/{i}/{curtain}'), order_id=order_id,
                                              width=round(2.4+(i%4)*0.2+curtain*0.4,2), height=round(2.6+(i%3)*0.1,2)))
            workers = [('CREATOR', uid(f'employee/{i%2}')), ('SEWER', uid(f'employee/{2+i%2}')),
                       ('INSTALLER', uid(f'employee/{4+i%2}'))]
            for position, (role, user_id) in enumerate(workers):
                tables['order_assignments'].append(dict(id=uid(f'assignment/{i}/{role}'), order_id=order_id,
                                                       user_id=user_id, role=role,
                                                       assigned_at=ts(created+timedelta(hours=position))))
            subtotal = Decimal('0')
            if status not in ('ORDERED','CANCELED'):
                for material, quantity in [(i%4,8+(i%4)*2),(4+i%2,4+i%3),(6+i%2,2)]:
                    tables['stock_movements'].append(dict(id=uid(f'out/{i}/{material}'), material_id=uid(f'material/{material}'),
                                                         supplier_id=None, order_id=order_id, type='OUT', quantity=quantity,
                                                         created_at=ts(created+timedelta(days=1))))
                    tables['materials'][material]['quantity'] -= quantity
                    subtotal += Decimal(str(quantity))*Decimal(str(tables['materials'][material]['price']))
            if status == 'COMPLETED':
                tables['invoice_requests'].append(dict(id=uid(f'invoice-request/{i}'), order_id=order_id,
                                                      requested_at=ts(created+timedelta(days=4))))
                if variant < 2:
                    discount = Decimal('0') if variant == 0 else Decimal('5')
                    gross = Decimal(str(money(subtotal*(1+args.tax_rate))))
                    tables['invoices'].append(dict(id=uid(f'invoice/{i}'), order_id=order_id,
                                                  customer_id=uid(f'customer/{customer}'), subtotal=money(subtotal),
                                                  tax_rate=float(args.tax_rate), discount=float(discount),
                                                  total=money(gross*(1-discount/100)),
                                                  issued_at=ts(created+timedelta(days=5))))
            scenarios.append(dict(label=f'DEMO-{i+1:02d}', id=order_id, status=status,
                                  customer_phone=tables['customer_information'][customer]['phone'],
                                  invoice='issued' if status=='COMPLETED' and variant<2 else
                                          'requested_pending' if status=='COMPLETED' else 'not_eligible'))
    expected = dict(users=6,user_roles=6,customer_information=10,customer_addresses=12,suppliers=3,materials=8,
                    orders=18,curtains=36,order_assignments=54,stock_movements=44,invoice_requests=3,invoices=2)
    assert {name:len(rows) for name,rows in tables.items()} == expected
    assert all(m['quantity'] >= 0 for m in tables['materials'])
    assert len({u['phone'] for u in tables['users']})==6
    assert all(u['phone']!='0354023611' and len(u['phone'])==10 for u in tables['users'])
    for name, rows in tables.items():
        if name != 'user_roles':
            assert len({row['id'] for row in rows}) == len(rows)
    manifest = dict(status='prepared_for_approved_reset', generated_at=ts(now), tax_rate=float(args.tax_rate),
                    source='Approved docs/demo-data-reset-plan.md; fake DEMO-labelled data only',
                    tables=tables, employee_roles=employee_roles, scenarios=scenarios)
    output.write_text(json.dumps(manifest, ensure_ascii=False, indent=2)+'\n')
    print('Prepared demo manifest: '+json.dumps(expected))


if __name__ == '__main__':
    main()
