"""Render the two approved sets, keeping existing originals."""
import sys
import getpass
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import tang_seedream as ark

sets = {
    "franks": ("中世纪西欧法兰克王国", [
        '村落。朴实低矮的法兰克农舍，粗橡木框架、土黄色泥墙、厚稻草人字坡屋顶，木栅栏前院、柴堆木桶，绝无塔楼。',
        '集镇。朴素单层的法兰克木构长厅，黑棕橡木交叉梁，乳白墙，暗红瓦坡屋顶，石烟囱，门廊及小木围栏。绝无塔楼。',
        '城镇。二层法兰克市政厅，浅色石砌底层、上层深棕半木构白墙，陡峭蓝灰石板坡屋顶，带一座小钟亭，石阶与紧凑前院。',
        '城市。法兰克石砌城馆，厚重灰白石砌三层方形主楼，深蓝灰石板四坡顶，门厅两侧一对蓝色锥顶圆塔，蓝金挂旗，矮墙石铺前院。',
        '王都。法兰克皇家城堡，精致白石主堡，深钴蓝高耸锥形屋顶，烫金尖顶、蓝金帷幔，四座角塔围拢王室大厅，宽阔拱形正门，紧凑院落。',
        '帝国。壮观辉煌的法兰克帝国皇宫建筑群，象牙白石，主体是高耸的多层加洛林宫殿，深皇家蓝陡坡瓦顶，鎏金屋脊，多重尖顶圆塔错落围拢，金饰蓝旗，中轴阶梯及华美门楼，宽阔石围墙，完整紧凑。'
    ]),
    "byzantium": ("中世纪东罗马拜占庭帝国", [
        '村落。朴素低矮的地中海小石屋，粗糙米黄石块砌墙，浅坡陶红筒瓦屋顶，拱形木门，石矮墙小院，陶罐两只。绝无穹顶。',
        '集镇。朴素的单层东罗马石砌议事厅，暖白灰泥墙夹暗红砖带，陶红瓦斜屋顶，前面三道圆拱廊柱，侧房、石板小院，无穹顶。',
        '城镇。拜占庭行政厅，两层暖白石墙嵌红砖条，前方石柱圆拱廊，陶瓦屋顶中央一座小型赤陶圆穹顶，正面台阶，方形院落。',
        '城市。拜占庭穹顶市政厅，主楼一座高耸的大型赤铜红穹顶，底部两侧阶梯状半穹顶，暖白石红砖相间的拱廊，紫色挂幔，前广场石栏杆。',
        '王都。拜占庭紫宫，中央一座高耸巨大的孔雀绿铜圆穹顶有金色穹顶肋和金顶饰，两侧四座小圆顶，暖白大理石墙和红砖圆拱廊，贵族紫色帷幕、金色马赛克门廊、中央石阶。',
        '帝国。宏伟华丽的君士坦丁堡帝国大皇宫建筑群。中央巨大的金色半球圆穹顶悬于多层鼓座上，周围分布大小青铜绿圆穹顶、金色半穹顶，暖白大理石与红砖圆拱长廊围合，紫金挂幔，金色镶嵌画，正面大阶梯，层级明确。绝无尖塔。'
    ])
}
if __name__ == '__main__':
    style = ark.STYLE + '建筑不要裁切，左右留白至少8%。背景纯白，去掉所有投影。'
    ark.key = getpass.getpass('Ark: ')
    for nation,(era,levels) in sets.items():
        ark.OUT = Path(__file__).resolve().parents[1] / 'art' / nation
        ark.OUT.mkdir(exist_ok=True)
        ark.STYLE = style.replace('中国唐代',era)
        ark.LEVELS = levels
        print(nation,flush=True)
        with ThreadPoolExecutor(3) as pool:
            if not all(list(pool.map(ark.run,range(1,7)))):
                sys.exit(1)
