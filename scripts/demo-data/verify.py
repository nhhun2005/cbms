"""Verify the applied demo via HTTP; only authentication sessions are written."""

import http.cookiejar
import json
from collections import Counter
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import HTTPCookieProcessor, Request, build_opener


def main():
    root = Path(__file__).resolve().parents[2]
    manifest = json.loads((root/'docs/demo-data-manifest.json').read_text())
    report_path = root/'docs/demo-data-application.json'
    report = json.loads(report_path.read_text())
    assert report['status'] == 'committed_verified'
    credentials = json.loads((Path(report['backup_directory'])/'demo-credentials.json').read_text())
    base = 'http://127.0.0.1:8080/api/v1'
    anonymous = build_opener()
    calls = 0

    def api(path, body=None, client=anonymous, headers=None):
        nonlocal calls
        request = Request(base+path, data=None if body is None else json.dumps(body).encode(),
                          headers={'Content-Type':'application/json', **(headers or {})})
        with client.open(request, timeout=30) as response:
            calls += 1
            return json.load(response)['data']

    expected = {'/users':7,'/customers':10,'/suppliers':3,'/materials':8,'/orders':18,
                '/stock-movements':44,'/invoices':2,'/roles':4,'/permissions':16}
    for path, count in expected.items():
        assert len(api(path)) == count, 'API count mismatch: '+path
    orders = api('/orders')
    assert Counter(o['status'] for o in orders) == Counter({s:3 for s in ['ORDERED','SEWING','SEWN','INSTALLING','COMPLETED','CANCELED']})
    assert sum(len(o['curtains']) for o in orders)==36
    assert sum(len(o['assignments']) for o in orders)==54
    assert all(o['customerAddress']['customerId']==o['customer']['id'] for o in orders)
    assert api('/invoice-requests')['totalElements']==3
    assert Counter(r['status'] for r in api('/invoice-requests')['content'])==Counter(ISSUED=2,PENDING=1)
    owner=api('/users/96e3cf2d-2934-40d4-8a25-a51e86eb54a4')
    assert owner['phone']=='0354023611' and owner['status']=='WORKING' and owner['roles']==['Chủ tiệm']
    for credential in credentials:
        jar=http.cookiejar.CookieJar()
        client=build_opener(HTTPCookieProcessor(jar))
        csrf=api('/auth/csrf',client=client)
        user=api('/auth/login',{'phone':credential['phone'],'password':credential['password']},client,
                 {csrf['headerName']:csrf['token']})
        assert user['id']==credential['id'] and user['roles']==[credential['role']]
        role=next(r for r in json.loads((root/'docs/rbac-permission-plan.json').read_text())['roles'] if r['name']==credential['role'])
        assert set(user['permissions'])==set(role['permissions'])
        assert api('/auth/me',client=client)['id']==credential['id']
        assignments=api('/orders/assignments/user/'+credential['id'],client=client)
        assert assignments, 'Demo employee has no assignments'
        csrf=api('/auth/csrf',client=client)
        api('/auth/logout',{},client,{csrf['headerName']:csrf['token']})
        try:
            api('/auth/me',client=client)
            raise AssertionError('Session survived logout')
        except HTTPError as error:
            assert error.code==401
            calls += 1
    for scenario in manifest['scenarios']:
        order=api('/public/orders/'+scenario['id']+'/lookup',{'phone':scenario['customer_phone']})
        assert order['id']==scenario['id'] and order['status']==scenario['status']
        assert order['priceStatus']==('ISSUED' if scenario['invoice']=='issued' else 'UNAVAILABLE')
        if scenario['status']=='COMPLETED':
            request=api('/public/orders/'+scenario['id']+'/invoice-request/lookup',{'phone':scenario['customer_phone']})
            assert request['status']==('ISSUED' if scenario['invoice']=='issued' else 'PENDING')
    report['http_verification'] = dict(status='passed', requests=calls, demo_logins=6,
                                     demo_logouts=6, public_order_lookups=18,
                                     domain_records_created_by_checks=0)
    report_path.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    print('HTTP verification passed: '+json.dumps(report['http_verification']))


if __name__ == '__main__':
    main()
