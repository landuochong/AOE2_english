"""Generate only missing Tang town centre originals with the opted-in Ark model."""
import base64, getpass, json, sys, urllib.request, urllib.error
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
OUT = Path(__file__).resolve().parents[1] / 'art/tang'
OUT.mkdir(parents=True,exist_ok=True)
LEVELS=[
'一级 村落。极朴素低矮的一座三开间木屋，粗木梁黄泥墙，厚实金褐稻草屋顶，竹篱小前院，院角放两只陶缸和一小捆柴。绝无瓦顶和宫殿。',
'二级 集镇。一座朴实的单层三开间小木构厅堂，深棕木柱，米黄夯土墙，蓝灰瓦单檐屋面，前廊，两侧简陋矮木围栏，一侧有小棚和货箱。绝无楼阁。',
'三级 城镇。规整的单层县衙，五开间朱红木柱，深青瓦单檐歇山顶，正面三步石阶，两侧各有一间小耳房，低矮灰砖围墙，正面院门敞开。院落紧凑。',
'四级 城市。高大的二层府衙楼阁，双层深青色瓦顶，红柱、米色墙面、斗拱，两旁各一座较低的飞檐侧楼，白石平台和宽阔中央阶梯，方形院落，华丽庄严。',
'五级 王都。气派的王府，重檐庑殿顶，孔雀青琉璃瓦，醒目的鎏金屋脊与斗拱，朱红柱，双层白玉台基，前方左右对称门阙，中央宽阶，几处朱红宫墙，皇家气象，结构紧凑。',
'六级 帝国。极华丽恢弘的大唐帝宫建筑群，主体宏伟巨大金黄色琉璃瓦重檐宫殿居中，深红朱柱，金色鸱吻，三重汉白玉高台和中轴御阶，四角较矮的金瓦角楼与红色回廊相连，主殿明显高于配楼，层次清晰。']
STYLE='制作一个独立的中国唐代历史策略游戏建筑精灵，精致写实的手绘着色3D预渲染微缩模型，轮廓清晰，木质和瓦片纹理清晰，饱和温暖，左上柔和日光，自阴影明显。固定正交等距轴测视图，从右前上方俯看30度，看见正面与右侧面，正门朝左下，垂直线竖直，平行投影。整个建筑作为单个紧凑整体，完整居中放在横幅中间，左右宽留白，上下留白各8%。纯白色无缝背景RGB255，无地面投影，底部仅保留齐整的薄土色菱形地基。绝对没有文字、数字、牌匾、标识、人物、树、天空、风景、地平线、水印、UI或边框，不画对比图。只画这一个建筑，不显示等级或名称。'
def run(i):
    out=OUT/f'{i}.png'
    if out.exists(): return True
    body=dict(model='doubao-seedream-5-5-261028',size='2048x1152',response_format='b64_json',watermark=False,prompt=STYLE+LEVELS[i-1])
    req=urllib.request.Request('https://ark.cn-beijing.volces.com/api/v3/images/generations',data=json.dumps(body).encode(),headers={'Authorization':'Bearer '+key,'Content-Type':'application/json'})
    try:
        with urllib.request.urlopen(req,timeout=200) as resp: result=json.load(resp)
        item=result['data'][0]
        if 'b64_json' not in item:
            print(i,'no image',item.get('error',{}).get('code'));return False
        raw=base64.b64decode(item['b64_json'])
        assert raw.startswith(b'\x89PNG')
        out.write_bytes(raw)
        print(i,'saved',len(raw),flush=True)
        return True
    except urllib.error.HTTPError as e:
        print(i,e.code,json.loads(e.read()).get('error',{}).get('code'))
    except Exception as e: print(i,type(e).__name__,type(getattr(e,'reason',None)).__name__)
    return False
if __name__=='__main__':
    ids=list(dict.fromkeys(map(int,sys.argv[1:])))
    assert ids and all(1<=i<=6 for i in ids)
    key=getpass.getpass('Ark: ')
    with ThreadPoolExecutor(3) as pool:
        sys.exit(0 if all(list(pool.map(run,ids))) else 1)
