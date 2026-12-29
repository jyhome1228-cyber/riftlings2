import {departments} from './tenants.js'

// These colours and titles are shared by room signs, textiles and schedules.
export const offices = {
 2:{english:'SALES',bg:'#22504b',fabric:0xa2ffcc,form:'고객사 상담 기록',
    tasks:['신규 상담','견적 검토','외근 준비','거래처 방문','계약 확인','실적 보고']},
 3:{english:'DESIGN STUDIO',bg:'#172935',fabric:0xffffff,form:'인쇄물 교정 확인서',
    tasks:['브랜드 시안','인쇄 감리','내부 검토','자료 조사','수정 확인','최종 전달']},
 4:{english:'ENGINEERING',bg:'#203e70',fabric:0x91c5ff,form:'서비스 배포 점검표',
    tasks:['주간 회의','기능 개발','코드 리뷰','장애 점검','배포 준비','결과 공유']},
 5:{english:'MARKETING',bg:'#702c36',fabric:0xff9191,form:'캠페인 결과 보고서',
    tasks:['매체 선정','광고 집행','지표 분석','제품 촬영','카피 검토','성과 보고']},
 6:{english:'OPERATIONS',bg:'#514133',fabric:0xffce85,form:'월말 비용 정산서',
    tasks:['예산 검토','입사 교육','비용 정산','면접 일정','품의 결재','실적 정리']},
 7:{english:'EXECUTIVE OFFICE',bg:'#242732',fabric:0xdabc84,form:'이사회 의사록',
    tasks:['경영 회의','안건 검토','인사 심의','신규 투자','실적 발표','이사회 소집']}
}
for(const [floor,office] of Object.entries(offices))office.name=departments[floor]
