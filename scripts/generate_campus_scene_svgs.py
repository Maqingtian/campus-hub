from pathlib import Path


OUT_DIR = Path("public/illustrations/campus-scenes")
WIDTH = 1440
HEIGHT = 960


def svg_wrap(body: str) -> str:
    return f"""<svg width="{WIDTH}" height="{HEIGHT}" viewBox="0 0 {WIDTH} {HEIGHT}" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="120" y1="60" x2="1280" y2="920" gradientUnits="userSpaceOnUse">
      <stop stop-color="#FFF8EC" />
      <stop offset="0.48" stop-color="#EFF7FF" />
      <stop offset="1" stop-color="#E8F7F1" />
    </linearGradient>
    <linearGradient id="card" x1="0" y1="0" x2="240" y2="220" gradientUnits="userSpaceOnUse">
      <stop stop-color="#FFFFFF" />
      <stop offset="1" stop-color="#F2F8FF" />
    </linearGradient>
    <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="18" stdDeviation="18" flood-color="#16324F" flood-opacity="0.14"/>
    </filter>
  </defs>
  <rect width="{WIDTH}" height="{HEIGHT}" rx="42" fill="url(#bg)"/>
  <circle cx="1180" cy="160" r="140" fill="#F9D9A3" fill-opacity="0.28"/>
  <circle cx="180" cy="120" r="120" fill="#BFEAD7" fill-opacity="0.42"/>
  <circle cx="1240" cy="760" r="180" fill="#B8D7F8" fill-opacity="0.22"/>
  <path d="M0 772C212 706 328 692 490 724C668 758 780 844 954 846C1120 848 1254 766 1440 714V960H0V772Z" fill="#DDF1EA"/>
  <path d="M0 820C190 772 376 768 560 796C720 822 840 884 1016 886C1162 888 1298 846 1440 800V960H0V820Z" fill="#CDE7FF" fill-opacity="0.56"/>
  {body}
</svg>
"""


def card(x, y, w, h, accents=("#0F766E", "#F97316")):
    return f"""
  <g filter="url(#shadow)">
    <rect x="{x}" y="{y}" width="{w}" height="{h}" rx="28" fill="url(#card)"/>
  </g>
  <rect x="{x+26}" y="{y+28}" width="{w-52}" height="18" rx="9" fill="{accents[0]}" fill-opacity="0.18"/>
  <rect x="{x+26}" y="{y+60}" width="{w*0.56}" height="14" rx="7" fill="#D6E7F8"/>
  <rect x="{x+26}" y="{y+88}" width="{w*0.42}" height="14" rx="7" fill="#D6E7F8"/>
  <rect x="{x+26}" y="{y+h-62}" width="{w*0.28}" height="16" rx="8" fill="{accents[1]}" fill-opacity="0.22"/>
"""


def window_grid(x, y, cols=3, rows=3, gap=20, color="#D6E8F9"):
    blocks = []
    for row in range(rows):
        for col in range(cols):
            blocks.append(
                f'<rect x="{x + col * gap}" y="{y + row * gap}" width="12" height="12" rx="4" fill="{color}"/>'
            )
    return "\n  ".join(blocks)


def building(x, y, w, h, tone="#F7FBFF", roof="#2F5D8A"):
    return f"""
  <g filter="url(#shadow)">
    <rect x="{x}" y="{y}" width="{w}" height="{h}" rx="26" fill="{tone}"/>
  </g>
  <rect x="{x+26}" y="{y+26}" width="{w-52}" height="20" rx="10" fill="{roof}" fill-opacity="0.16"/>
  {window_grid(x + 38, y + 70, cols=4, rows=4, gap=26)}
  <rect x="{x + w/2 - 30}" y="{y + h - 82}" width="60" height="82" rx="18" fill="{roof}" fill-opacity="0.18"/>
"""


def pin(x, y, color="#F97316"):
    return f"""
  <path d="M{x} {y}C{x+18} {y} {x+32} {y+14} {x+32} {y+32}C{x+32} {y+58} {x} {y+92} {x} {y+92}C{x} {y+92} {x-32} {y+58} {x-32} {y+32}C{x-32} {y+14} {x-18} {y} {x} {y}Z" fill="{color}"/>
  <circle cx="{x}" cy="{y+32}" r="12" fill="#FFF8EC"/>
"""


def path_line(points, stroke="#6AA8E8", width=10):
    d = " ".join(
        [f'M {points[0][0]} {points[0][1]}']
        + [f'L {point[0]} {point[1]}' for point in points[1:]]
    )
    return f'<path d="{d}" stroke="{stroke}" stroke-width="{width}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'


def desk(x, y, w=340, h=28):
    return f"""
  <rect x="{x}" y="{y}" width="{w}" height="{h}" rx="14" fill="#D07F4A"/>
  <rect x="{x+20}" y="{y+22}" width="18" height="88" rx="9" fill="#A95F35"/>
  <rect x="{x+w-38}" y="{y+22}" width="18" height="88" rx="9" fill="#A95F35"/>
"""


def laptop(x, y, scale=1.0):
    w = 122 * scale
    h = 82 * scale
    return f"""
  <rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{18*scale}" fill="#203A59"/>
  <rect x="{x+10*scale}" y="{y+10*scale}" width="{w-20*scale}" height="{h-22*scale}" rx="{12*scale}" fill="#8DE3C4"/>
  <rect x="{x-8*scale}" y="{y+h-4*scale}" width="{w+16*scale}" height="{16*scale}" rx="{8*scale}" fill="#9CB8D6"/>
"""


def phone(x, y, scale=1.0):
    w = 110 * scale
    h = 180 * scale
    return f"""
  <rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{28*scale}" fill="#203A59"/>
  <rect x="{x+10*scale}" y="{y+14*scale}" width="{w-20*scale}" height="{h-28*scale}" rx="{22*scale}" fill="#F7FBFF"/>
  <rect x="{x+w/2-18*scale}" y="{y+28*scale}" width="{36*scale}" height="{8*scale}" rx="{4*scale}" fill="#D0DDED"/>
  <circle cx="{x+w/2}" cy="{y+h-18*scale}" r="{6*scale}" fill="#D0DDED"/>
"""


def bubble_card(x, y, w=160, h=80, accent="#0F766E"):
    return f"""
  <g filter="url(#shadow)">
    <rect x="{x}" y="{y}" width="{w}" height="{h}" rx="22" fill="#FFFFFF"/>
  </g>
  <rect x="{x+20}" y="{y+18}" width="{w-40}" height="14" rx="7" fill="{accent}" fill-opacity="0.16"/>
  <rect x="{x+20}" y="{y+42}" width="{w*0.42}" height="12" rx="6" fill="#D6E7F8"/>
"""


def notebook(x, y, accent="#F97316"):
    return f"""
  <rect x="{x}" y="{y}" width="96" height="126" rx="18" fill="#FFF8EC" stroke="#F2C26B" stroke-width="4"/>
  <rect x="{x+18}" y="{y+18}" width="60" height="10" rx="5" fill="{accent}" fill-opacity="0.28"/>
  <rect x="{x+18}" y="{y+40}" width="60" height="8" rx="4" fill="#D6E7F8"/>
  <rect x="{x+18}" y="{y+60}" width="60" height="8" rx="4" fill="#D6E7F8"/>
  <rect x="{x+18}" y="{y+80}" width="60" height="8" rx="4" fill="#D6E7F8"/>
"""


def board(x, y, w=280, h=180):
    return f"""
  <g filter="url(#shadow)">
    <rect x="{x}" y="{y}" width="{w}" height="{h}" rx="26" fill="#FFFDF8"/>
  </g>
  <rect x="{x+18}" y="{y+20}" width="{w-36}" height="22" rx="11" fill="#0F766E" fill-opacity="0.14"/>
  <circle cx="{x+52}" cy="{y+88}" r="18" fill="#BDE3FF"/>
  <circle cx="{x+112}" cy="{y+116}" r="18" fill="#F8C28F"/>
  <circle cx="{x+172}" cy="{y+88}" r="18" fill="#BEEAD8"/>
  {path_line([(x+52, y+88), (x+112, y+116), (x+172, y+88)], stroke="#6E95C4", width=6)}
"""


def poster(x, y, w=160, h=220, accent="#F97316"):
    return f"""
  <g filter="url(#shadow)">
    <rect x="{x}" y="{y}" width="{w}" height="{h}" rx="26" fill="#FFFFFF"/>
  </g>
  <rect x="{x+20}" y="{y+24}" width="{w-40}" height="22" rx="11" fill="{accent}" fill-opacity="0.16"/>
  <circle cx="{x+48}" cy="{y+92}" r="20" fill="#BDE3FF"/>
  <rect x="{x+82}" y="{y+78}" width="{w-104}" height="12" rx="6" fill="#D6E7F8"/>
  <rect x="{x+82}" y="{y+100}" width="{w-88}" height="12" rx="6" fill="#D6E7F8"/>
  <rect x="{x+20}" y="{y+152}" width="{w-40}" height="40" rx="16" fill="#E8F7F1"/>
"""


def calendar_card(x, y):
    return f"""
  <g filter="url(#shadow)">
    <rect x="{x}" y="{y}" width="170" height="170" rx="30" fill="#FFFFFF"/>
  </g>
  <rect x="{x}" y="{y}" width="170" height="42" rx="30" fill="#F97316"/>
  <rect x="{x+28}" y="{y+64}" width="24" height="24" rx="8" fill="#D6E7F8"/>
  <rect x="{x+72}" y="{y+64}" width="24" height="24" rx="8" fill="#BDE3FF"/>
  <rect x="{x+116}" y="{y+64}" width="24" height="24" rx="8" fill="#D6E7F8"/>
  <rect x="{x+28}" y="{y+106}" width="24" height="24" rx="8" fill="#D6E7F8"/>
  <rect x="{x+72}" y="{y+106}" width="24" height="24" rx="8" fill="#BEEAD8"/>
  <rect x="{x+116}" y="{y+106}" width="24" height="24" rx="8" fill="#D6E7F8"/>
"""


def tree(x, y, scale=1.0):
    return f"""
  <rect x="{x+28*scale}" y="{y+80*scale}" width="{20*scale}" height="{70*scale}" rx="{10*scale}" fill="#A95F35"/>
  <circle cx="{x+38*scale}" cy="{y+52*scale}" r="{42*scale}" fill="#8BD0A3"/>
  <circle cx="{x+16*scale}" cy="{y+70*scale}" r="{28*scale}" fill="#5FBF8D"/>
  <circle cx="{x+62*scale}" cy="{y+72*scale}" r="{26*scale}" fill="#5FBF8D"/>
"""


def face(x, y, scale=1.0):
    return f"""
  <circle cx="{x}" cy="{y}" r="{34*scale}" fill="#F1C8A8"/>
  <circle cx="{x-10*scale}" cy="{y+4*scale}" r="{3.5*scale}" fill="#2C2C2C"/>
  <circle cx="{x+10*scale}" cy="{y+4*scale}" r="{3.5*scale}" fill="#2C2C2C"/>
  <path d="M {x-10*scale} {y+18*scale} Q {x} {y+26*scale} {x+10*scale} {y+18*scale}" stroke="#C87066" stroke-width="{4*scale}" stroke-linecap="round" fill="none"/>
"""


def hair(x, y, scale=1.0, style="short"):
    if style == "bob":
        return f"""
  <path d="M {x-32*scale} {y-2*scale} C {x-34*scale} {y-42*scale} {x-8*scale} {y-60*scale} {x} {y-60*scale} C {x+16*scale} {y-60*scale} {x+34*scale} {y-40*scale} {x+34*scale} {y-2*scale} L {x+26*scale} {y+26*scale} C {x+14*scale} {y+18*scale} {x-14*scale} {y+18*scale} {x-26*scale} {y+26*scale} Z" fill="#25293A"/>
"""
    return f"""
  <path d="M {x-32*scale} {y-2*scale} C {x-28*scale} {y-44*scale} {x-6*scale} {y-62*scale} {x+10*scale} {y-56*scale} C {x+32*scale} {y-50*scale} {x+36*scale} {y-28*scale} {x+28*scale} {y-4*scale} C {x+12*scale} {y-14*scale} {x-14*scale} {y-14*scale} {x-32*scale} {y-2*scale} Z" fill="#25293A"/>
"""


def student(x, y, scale=1.0, shirt="#5FA8FF", pants="#314A69", pose="stand", hair_style="short"):
    head_x = x
    head_y = y
    neck_y = y + 36 * scale
    torso_y = neck_y + 8 * scale

    if pose == "sit":
        body = f"""
  <rect x="{x-30*scale}" y="{torso_y}" width="{60*scale}" height="{76*scale}" rx="{24*scale}" fill="{shirt}"/>
  <path d="M {x-20*scale} {torso_y+70*scale} Q {x-46*scale} {torso_y+98*scale} {x-58*scale} {torso_y+132*scale}" stroke="{pants}" stroke-width="{14*scale}" stroke-linecap="round" fill="none"/>
  <path d="M {x+20*scale} {torso_y+70*scale} Q {x+8*scale} {torso_y+110*scale} {x+42*scale} {torso_y+136*scale}" stroke="{pants}" stroke-width="{14*scale}" stroke-linecap="round" fill="none"/>
  <path d="M {x-30*scale} {torso_y+24*scale} Q {x-64*scale} {torso_y+46*scale} {x-82*scale} {torso_y+72*scale}" stroke="#F1C8A8" stroke-width="{12*scale}" stroke-linecap="round" fill="none"/>
  <path d="M {x+30*scale} {torso_y+24*scale} Q {x+62*scale} {torso_y+28*scale} {x+82*scale} {torso_y+50*scale}" stroke="#F1C8A8" stroke-width="{12*scale}" stroke-linecap="round" fill="none"/>
"""
    elif pose == "walk":
        body = f"""
  <rect x="{x-28*scale}" y="{torso_y}" width="{56*scale}" height="{88*scale}" rx="{24*scale}" fill="{shirt}"/>
  <path d="M {x-14*scale} {torso_y+84*scale} Q {x-34*scale} {torso_y+118*scale} {x-18*scale} {torso_y+156*scale}" stroke="{pants}" stroke-width="{14*scale}" stroke-linecap="round" fill="none"/>
  <path d="M {x+12*scale} {torso_y+84*scale} Q {x+34*scale} {torso_y+112*scale} {x+40*scale} {torso_y+156*scale}" stroke="{pants}" stroke-width="{14*scale}" stroke-linecap="round" fill="none"/>
  <path d="M {x-28*scale} {torso_y+28*scale} Q {x-66*scale} {torso_y+34*scale} {x-86*scale} {torso_y+16*scale}" stroke="#F1C8A8" stroke-width="{12*scale}" stroke-linecap="round" fill="none"/>
  <path d="M {x+28*scale} {torso_y+24*scale} Q {x+54*scale} {torso_y+46*scale} {x+72*scale} {torso_y+82*scale}" stroke="#F1C8A8" stroke-width="{12*scale}" stroke-linecap="round" fill="none"/>
"""
    else:
        body = f"""
  <rect x="{x-30*scale}" y="{torso_y}" width="{60*scale}" height="{92*scale}" rx="{24*scale}" fill="{shirt}"/>
  <path d="M {x-16*scale} {torso_y+88*scale} Q {x-20*scale} {torso_y+126*scale} {x-18*scale} {torso_y+168*scale}" stroke="{pants}" stroke-width="{14*scale}" stroke-linecap="round" fill="none"/>
  <path d="M {x+16*scale} {torso_y+88*scale} Q {x+18*scale} {torso_y+128*scale} {x+20*scale} {torso_y+168*scale}" stroke="{pants}" stroke-width="{14*scale}" stroke-linecap="round" fill="none"/>
  <path d="M {x-30*scale} {torso_y+26*scale} Q {x-70*scale} {torso_y+38*scale} {x-88*scale} {torso_y+70*scale}" stroke="#F1C8A8" stroke-width="{12*scale}" stroke-linecap="round" fill="none"/>
  <path d="M {x+30*scale} {torso_y+26*scale} Q {x+70*scale} {torso_y+36*scale} {x+86*scale} {torso_y+8*scale}" stroke="#F1C8A8" stroke-width="{12*scale}" stroke-linecap="round" fill="none"/>
"""

    return f"""
  <g>
    {hair(head_x, head_y, scale, hair_style)}
    {face(head_x, head_y, scale)}
    <rect x="{x-8*scale}" y="{neck_y}" width="{16*scale}" height="{16*scale}" rx="{8*scale}" fill="#E8B892"/>
    {body}
  </g>
"""


def scene_entry_gate():
    return svg_wrap(
        f"""
  {building(116, 252, 280, 300, tone="#F6FBFF")}
  <path d="M 250 252 L 210 176 H 302 L 262 252 Z" fill="#F2B56A"/>
  {student(574, 454, 1.18, shirt="#5FA8FF", pose="walk")}
  {student(718, 466, 1.12, shirt="#F89A62", pose="walk", hair_style="bob")}
  {bubble_card(938, 194, 196, 96, accent="#0F766E")}
  {bubble_card(1118, 316, 172, 82, accent="#F97316")}
  {card(930, 468, 290, 222)}
  {pin(1274, 454, color="#0F766E")}
  {tree(1032, 666, 1.0)}
  {tree(214, 642, 0.9)}
"""
    )


def scene_walkway_friends():
    return svg_wrap(
        f"""
  {building(108, 244, 244, 272, tone="#F7FCFF")}
  {building(1188, 224, 186, 232, tone="#FFFDF8", roof="#E07A3E")}
  {path_line([(236, 654), (454, 604), (662, 630), (934, 568), (1218, 602)], stroke="#7CB0E2", width=12)}
  {student(510, 482, 1.16, shirt="#3DB28A", pose="walk")}
  {student(662, 500, 1.12, shirt="#F4A25E", pose="walk", hair_style="bob")}
  {student(854, 486, 1.06, shirt="#6B8DFF", pose="walk")}
  {bubble_card(1004, 174, 164, 80)}
  {tree(118, 642, 1.1)}
  {tree(1266, 634, 1.0)}
"""
    )


def scene_library_question():
    return svg_wrap(
        f"""
  {board(864, 164, 360, 232)}
  {desk(364, 650, 470)}
  {student(520, 444, 1.08, shirt="#5FA8FF", pose="sit")}
  {student(672, 430, 1.02, shirt="#F89A62", pose="sit", hair_style="bob")}
  {student(990, 488, 1.06, shirt="#3DB28A", pose="stand")}
  {notebook(468, 516)}
  {notebook(626, 532, accent="#0F766E")}
  {bubble_card(266, 218, 182, 92, accent="#F97316")}
  {bubble_card(250, 338, 150, 74, accent="#0F766E")}
"""
    )


def scene_study_circle():
    return svg_wrap(
        f"""
  <ellipse cx="712" cy="624" rx="280" ry="90" fill="#D6EAF8"/>
  {desk(470, 572, 470, 30)}
  {student(470, 448, 0.98, shirt="#5FA8FF", pose="sit")}
  {student(714, 430, 1.06, shirt="#3DB28A", pose="sit", hair_style="bob")}
  {student(950, 454, 1.0, shirt="#F89A62", pose="sit")}
  {laptop(646, 500, 0.95)}
  {notebook(572, 492, accent="#0F766E")}
  {notebook(858, 498, accent="#F97316")}
  {bubble_card(244, 220, 176, 84, accent="#0F766E")}
  {bubble_card(1022, 236, 176, 84, accent="#F97316")}
"""
    )


def scene_teaching_board():
    return svg_wrap(
        f"""
  {board(824, 166, 388, 246)}
  {student(654, 410, 1.12, shirt="#F4A25E", pose="stand", hair_style="bob")}
  <path d="M 726 482 Q 796 446 874 390" stroke="#F4A25E" stroke-width="10" stroke-linecap="round"/>
  {student(442, 518, 0.96, shirt="#5FA8FF", pose="sit")}
  {student(548, 540, 0.9, shirt="#3DB28A", pose="sit")}
  {desk(340, 662, 340)}
  {bubble_card(210, 210, 172, 84, accent="#F97316")}
  {bubble_card(1054, 486, 168, 76, accent="#0F766E")}
"""
    )


def scene_event_lawn():
    return svg_wrap(
        f"""
  {poster(184, 198, 176, 236, accent="#0F766E")}
  <rect x="714" y="304" width="280" height="124" rx="38" fill="#F8C28F"/>
  <rect x="742" y="332" width="224" height="18" rx="9" fill="#FFFFFF" fill-opacity="0.72"/>
  <rect x="770" y="366" width="84" height="84" rx="42" fill="#FFFFFF" fill-opacity="0.48"/>
  {student(640, 520, 1.06, shirt="#5FA8FF", pose="walk")}
  {student(818, 518, 1.0, shirt="#3DB28A", pose="walk", hair_style="bob")}
  {student(978, 526, 1.02, shirt="#F89A62", pose="walk")}
  {tree(1120, 594, 1.0)}
  {tree(118, 620, 1.02)}
  {bubble_card(1026, 208, 168, 80, accent="#F97316")}
"""
    )


def scene_event_planner():
    return svg_wrap(
        f"""
  {calendar_card(962, 212)}
  {poster(176, 214, 182, 252, accent="#F97316")}
  {desk(432, 664, 428)}
  {student(552, 470, 1.02, shirt="#3DB28A", pose="sit", hair_style="bob")}
  {student(738, 448, 1.08, shirt="#5FA8FF", pose="stand")}
  {laptop(626, 538, 0.88)}
  {notebook(486, 526, accent="#0F766E")}
  {bubble_card(944, 446, 196, 96, accent="#0F766E")}
"""
    )


def scene_team_laptop():
    return svg_wrap(
        f"""
  {desk(480, 654, 410)}
  {student(510, 478, 1.04, shirt="#5FA8FF", pose="sit")}
  {student(694, 430, 1.1, shirt="#F89A62", pose="sit", hair_style="bob")}
  {student(900, 478, 1.02, shirt="#3DB28A", pose="sit")}
  {laptop(624, 520, 1.06)}
  {bubble_card(224, 250, 174, 82, accent="#0F766E")}
  {bubble_card(1048, 238, 174, 82, accent="#F97316")}
"""
    )


def scene_team_schedule():
    return svg_wrap(
        f"""
  {board(874, 184, 340, 236)}
  {student(630, 438, 1.08, shirt="#3DB28A", pose="stand")}
  <path d="M 704 512 Q 818 470 932 352" stroke="#3DB28A" stroke-width="12" stroke-linecap="round"/>
  {student(466, 516, 0.98, shirt="#F89A62", pose="sit", hair_style="bob")}
  {desk(382, 664, 300)}
  {calendar_card(188, 244)}
  {bubble_card(1024, 506, 174, 80, accent="#F97316")}
"""
    )


def scene_team_review():
    return svg_wrap(
        f"""
  {card(190, 202, 246, 188)}
  {desk(536, 650, 360)}
  {student(566, 486, 1.04, shirt="#5FA8FF", pose="sit")}
  {student(774, 462, 1.08, shirt="#F89A62", pose="stand", hair_style="bob")}
  {laptop(650, 518, 0.96)}
  {bubble_card(1018, 230, 180, 84, accent="#0F766E")}
  {bubble_card(1038, 344, 160, 74, accent="#F97316")}
  {notebook(998, 506, accent="#0F766E")}
"""
    )


def scene_map_wayfinding():
    return svg_wrap(
        f"""
  {building(154, 240, 250, 280, tone="#F7FCFF")}
  {building(1044, 214, 242, 286, tone="#FFFDF8", roof="#E07A3E")}
  {pin(612, 382, "#0F766E")}
  {pin(822, 542, "#F97316")}
  {pin(1000, 438, "#5FA8FF")}
  {path_line([(430, 618), (568, 520), (742, 578), (934, 458), (1106, 520)], stroke="#5FA8FF", width=12)}
  {student(520, 520, 1.02, shirt="#5FA8FF", pose="walk")}
  {student(706, 566, 1.0, shirt="#3DB28A", pose="walk", hair_style="bob")}
  {bubble_card(536, 218, 198, 92, accent="#0F766E")}
"""
    )


def scene_map_building():
    return svg_wrap(
        f"""
  {building(812, 192, 410, 334, tone="#F7FCFF")}
  {card(154, 238, 286, 220)}
  {pin(352, 506, "#F97316")}
  {student(590, 538, 1.04, shirt="#F89A62", pose="walk", hair_style="bob")}
  {student(744, 520, 1.0, shirt="#5FA8FF", pose="walk")}
  {path_line([(420, 588), (560, 598), (690, 560), (856, 592), (1046, 540)], stroke="#0F766E", width=10)}
  {tree(130, 636, 1.0)}
  {tree(1240, 628, 1.0)}
"""
    )


def scene_notification_phone():
    return svg_wrap(
        f"""
  {phone(846, 214, 1.4)}
  {student(560, 526, 1.08, shirt="#5FA8FF", pose="walk")}
  {student(722, 530, 1.0, shirt="#F89A62", pose="walk", hair_style="bob")}
  {bubble_card(934, 272, 164, 78, accent="#F97316")}
  {bubble_card(1018, 376, 174, 82, accent="#0F766E")}
  <circle cx="1168" cy="284" r="46" fill="#F97316" fill-opacity="0.18"/>
  <path d="M 1168 258 C 1168 236 1194 236 1194 258 C 1194 272 1184 282 1182 294 H 1154 C 1152 282 1142 272 1142 258 C 1142 236 1168 236 1168 258 Z" fill="#F97316"/>
"""
    )


def scene_notification_followup():
    return svg_wrap(
        f"""
  {desk(482, 660, 390)}
  {laptop(582, 502, 1.02)}
  {phone(1026, 282, 1.0)}
  {student(498, 476, 1.04, shirt="#3DB28A", pose="sit", hair_style="bob")}
  {student(844, 488, 1.04, shirt="#5FA8FF", pose="stand")}
  {bubble_card(1022, 520, 186, 86, accent="#0F766E")}
  {bubble_card(242, 242, 176, 80, accent="#F97316")}
"""
    )


def scene_workspace_desk():
    return svg_wrap(
        f"""
  {desk(498, 670, 420)}
  {laptop(610, 502, 1.04)}
  {student(744, 458, 1.08, shirt="#5FA8FF", pose="stand")}
  {card(980, 212, 220, 180)}
  {card(1042, 432, 190, 154)}
  {notebook(468, 508, accent="#0F766E")}
  {calendar_card(208, 248)}
"""
    )


def scene_workspace_review():
    return svg_wrap(
        f"""
  {card(178, 228, 260, 194)}
  {card(238, 454, 286, 206)}
  {student(706, 452, 1.08, shirt="#F89A62", pose="stand", hair_style="bob")}
  {student(878, 514, 1.0, shirt="#3DB28A", pose="sit")}
  {laptop(798, 562, 0.92)}
  {bubble_card(1048, 246, 170, 78, accent="#0F766E")}
  {bubble_card(1032, 360, 186, 86, accent="#F97316")}
"""
    )


def scene_library_solo():
    return svg_wrap(
        f"""
  {building(168, 216, 226, 258, tone="#F7FCFF")}
  {desk(482, 676, 390)}
  {student(702, 452, 1.08, shirt="#5FA8FF", pose="sit", hair_style="bob")}
  {laptop(590, 526, 0.92)}
  {notebook(512, 520, accent="#0F766E")}
  {card(1000, 206, 196, 164)}
  {bubble_card(1018, 414, 176, 82, accent="#F97316")}
  {tree(1188, 626, 1.0)}
"""
    )


def scene_question_forum():
    return svg_wrap(
        f"""
  {board(850, 180, 350, 228)}
  {desk(394, 672, 360)}
  {student(494, 496, 1.02, shirt="#F89A62", pose="sit")}
  {student(736, 456, 1.04, shirt="#3DB28A", pose="stand", hair_style="bob")}
  {laptop(532, 530, 0.88)}
  {bubble_card(218, 220, 188, 88, accent="#0F766E")}
  {bubble_card(1018, 500, 168, 78, accent="#F97316")}
  <path d="M 806 520 Q 876 460 960 374" stroke="#3DB28A" stroke-width="10" stroke-linecap="round"/>
"""
    )


def scene_event_stage():
    return svg_wrap(
        f"""
  <rect x="698" y="330" width="300" height="122" rx="40" fill="#2F5D8A"/>
  <rect x="724" y="354" width="248" height="20" rx="10" fill="#FFFFFF" fill-opacity="0.76"/>
  <rect x="770" y="392" width="156" height="18" rx="9" fill="#BDE3FF"/>
  {poster(184, 218, 178, 246, accent="#0F766E")}
  {student(582, 548, 0.98, shirt="#5FA8FF", pose="walk")}
  {student(768, 542, 1.02, shirt="#F89A62", pose="walk", hair_style="bob")}
  {student(936, 548, 0.98, shirt="#3DB28A", pose="walk")}
  {bubble_card(1028, 216, 164, 76, accent="#F97316")}
  {tree(118, 632, 1.0)}
"""
    )


def scene_event_booth():
    return svg_wrap(
        f"""
  {poster(152, 212, 176, 232, accent="#F97316")}
  {poster(1112, 230, 166, 220, accent="#0F766E")}
  {desk(442, 648, 430)}
  {student(548, 470, 1.02, shirt="#3DB28A", pose="stand", hair_style="bob")}
  {student(706, 490, 1.0, shirt="#5FA8FF", pose="walk")}
  {student(884, 468, 1.04, shirt="#F89A62", pose="stand")}
  {bubble_card(520, 242, 182, 84, accent="#0F766E")}
  {bubble_card(834, 246, 178, 82, accent="#F97316")}
"""
    )


def scene_partner_brainstorm():
    return svg_wrap(
        f"""
  {board(864, 176, 354, 236)}
  {desk(426, 676, 414)}
  {student(494, 488, 1.0, shirt="#5FA8FF", pose="sit")}
  {student(684, 452, 1.06, shirt="#F89A62", pose="stand", hair_style="bob")}
  {student(912, 500, 1.0, shirt="#3DB28A", pose="sit")}
  {laptop(578, 532, 0.92)}
  {bubble_card(210, 232, 172, 78, accent="#F97316")}
  {bubble_card(1018, 504, 170, 78, accent="#0F766E")}
  <path d="M 752 508 Q 842 462 956 342" stroke="#F89A62" stroke-width="10" stroke-linecap="round"/>
"""
    )


def scene_partner_pitch():
    return svg_wrap(
        f"""
  {board(842, 178, 372, 234)}
  {student(650, 444, 1.08, shirt="#3DB28A", pose="stand")}
  <path d="M 716 516 Q 822 478 928 372" stroke="#3DB28A" stroke-width="10" stroke-linecap="round"/>
  {student(438, 542, 0.94, shirt="#F89A62", pose="sit", hair_style="bob")}
  {student(548, 562, 0.9, shirt="#5FA8FF", pose="sit")}
  {desk(340, 684, 300)}
  {card(188, 220, 198, 158)}
  {bubble_card(1034, 500, 170, 76, accent="#F97316")}
"""
    )


def scene_map_kiosk():
    return svg_wrap(
        f"""
  {card(876, 210, 256, 236)}
  {pin(522, 438, "#0F766E")}
  {pin(698, 552, "#F97316")}
  {pin(1038, 528, "#5FA8FF")}
  {path_line([(424, 614), (560, 500), (722, 590), (930, 474), (1084, 548)], stroke="#5FA8FF", width=12)}
  {student(486, 548, 1.0, shirt="#5FA8FF", pose="walk")}
  {student(760, 540, 1.0, shirt="#F89A62", pose="walk", hair_style="bob")}
  {building(134, 250, 214, 252, tone="#F7FCFF")}
  {bubble_card(946, 254, 144, 70, accent="#F97316")}
"""
    )


def scene_map_route_planning():
    return svg_wrap(
        f"""
  {phone(968, 230, 1.26)}
  {building(170, 232, 248, 274, tone="#FFFDF8", roof="#E07A3E")}
  {path_line([(332, 614), (462, 570), (642, 612), (806, 520), (960, 556)], stroke="#0F766E", width=10)}
  {pin(470, 544, "#F97316")}
  {pin(760, 500, "#5FA8FF")}
  {student(544, 536, 1.02, shirt="#3DB28A", pose="walk")}
  {student(714, 520, 1.0, shirt="#F89A62", pose="walk", hair_style="bob")}
  {bubble_card(1012, 270, 158, 74, accent="#0F766E")}
"""
    )


def scene_notification_mail():
    return svg_wrap(
        f"""
  {phone(948, 232, 1.18)}
  {card(220, 230, 214, 170)}
  {student(560, 520, 1.04, shirt="#5FA8FF", pose="walk")}
  {student(734, 536, 1.0, shirt="#F89A62", pose="walk", hair_style="bob")}
  {bubble_card(982, 284, 158, 72, accent="#F97316")}
  {bubble_card(1010, 390, 176, 84, accent="#0F766E")}
  <path d="M 294 292 L 370 292 L 332 330 Z" fill="#F8C28F"/>
  <rect x="256" y="292" width="152" height="96" rx="20" fill="#FFFDF8" stroke="#F2C26B" stroke-width="4"/>
  <path d="M 272 306 L 332 352 L 392 306" stroke="#D9905A" stroke-width="5" fill="none"/>
"""
    )


def scene_notification_stream():
    return svg_wrap(
        f"""
  {card(188, 214, 238, 184)}
  {card(196, 440, 238, 184)}
  {phone(1028, 254, 1.02)}
  {student(680, 468, 1.06, shirt="#3DB28A", pose="stand", hair_style="bob")}
  {student(848, 520, 0.98, shirt="#5FA8FF", pose="sit")}
  {laptop(770, 558, 0.88)}
  {bubble_card(1010, 470, 184, 84, accent="#F97316")}
"""
    )


def scene_workspace_focus():
    return svg_wrap(
        f"""
  {desk(484, 674, 412)}
  {student(656, 458, 1.08, shirt="#5FA8FF", pose="sit")}
  {laptop(582, 522, 1.0)}
  {notebook(506, 520, accent="#F97316")}
  {card(970, 222, 204, 168)}
  {bubble_card(1020, 426, 176, 80, accent="#0F766E")}
  {calendar_card(204, 246)}
"""
    )


SCENES = {
    "entry-gate.svg": scene_entry_gate,
    "walkway-friends.svg": scene_walkway_friends,
    "library-question.svg": scene_library_question,
    "study-circle.svg": scene_study_circle,
    "teaching-board.svg": scene_teaching_board,
    "event-lawn.svg": scene_event_lawn,
    "event-planner.svg": scene_event_planner,
    "team-laptop.svg": scene_team_laptop,
    "team-schedule.svg": scene_team_schedule,
    "team-review.svg": scene_team_review,
    "map-wayfinding.svg": scene_map_wayfinding,
    "map-building.svg": scene_map_building,
    "notification-phone.svg": scene_notification_phone,
    "notification-followup.svg": scene_notification_followup,
    "workspace-desk.svg": scene_workspace_desk,
    "workspace-review.svg": scene_workspace_review,
    "library-solo.svg": scene_library_solo,
    "question-forum.svg": scene_question_forum,
    "event-stage.svg": scene_event_stage,
    "event-booth.svg": scene_event_booth,
    "partner-brainstorm.svg": scene_partner_brainstorm,
    "partner-pitch.svg": scene_partner_pitch,
    "map-kiosk.svg": scene_map_kiosk,
    "map-route-planning.svg": scene_map_route_planning,
    "notification-mail.svg": scene_notification_mail,
    "notification-stream.svg": scene_notification_stream,
    "workspace-focus.svg": scene_workspace_focus,
}


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for name, builder in SCENES.items():
        (OUT_DIR / name).write_text(builder(), encoding="utf-8")
    print(f"generated {len(SCENES)} svg files in {OUT_DIR}")


if __name__ == "__main__":
    main()
